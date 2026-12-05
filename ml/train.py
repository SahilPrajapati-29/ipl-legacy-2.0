"""Offline training from the immutable Sprint 1 SQLite snapshot; no network access."""
import json, math, sqlite3, hashlib, platform
from pathlib import Path
from collections import Counter, defaultdict
import numpy as np
import sklearn
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score, mean_absolute_error, mean_squared_error, r2_score
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'apps/web/src/lab-data'
OUT.mkdir(exist_ok=True)
DB=ROOT/'output/ipl_legacy.db'

def dump(path,obj):
    path.write_text(json.dumps(obj,indent=2,allow_nan=False)+'\n',encoding='utf8')

def split(year): return 'train' if year<=2019 else 'validation' if year<=2021 else 'test'
def phase(b): return 'powerplay' if b<36 else 'middle' if b<90 else 'death'
def features(r,b,w,target=None):
    common=[r,b,w,6*r/max(1,b)]
    return common if target is None else common+[target,target-r,6*(target-r)/max(1,120-b)]
def inference(model,x):
    z=model['intercept']+sum(c*(v-m)/s for c,v,m,s in zip(model['coef'],x,model['mean'],model['scale']))
    return 1/(1+math.exp(-z)) if model['kind']=='logistic' else max(x[0],z)

def main():
    db=sqlite3.connect(f'{DB.as_uri()}?mode=ro',uri=True);db.row_factory=sqlite3.Row
    # Use only ordinary, decisive 120-ball matches with both innings present and internally plausible legal counts.
    matches=db.execute("SELECT * FROM matches WHERE method IS NULL AND target_balls=120 AND target_runs>0 AND winner_id IS NOT NULL AND result IN ('runs','wickets') AND super_over=0 ORDER BY season,id").fetchall()
    data={k:defaultdict(list) for k in ('chase','score')}; populations=defaultdict(list); distributions=defaultdict(Counter); excluded=Counter()
    for m in matches:
        inns=db.execute('SELECT * FROM innings WHERE match_id=? AND number<=2 ORDER BY number',[m['id']]).fetchall()
        if len(inns)!=2: excluded['missing innings']+=1;continue
        events=[db.execute('SELECT * FROM deliveries WHERE innings_id=? ORDER BY event_no',[i['id']]).fetchall() for i in inns]
        totals=[(sum(d['total_runs'] for d in ev),sum(d['legal_ball'] for d in ev),sum(d['team_wicket'] for d in ev)) for ev in events]
        if any(not ev for ev in events) or any(b>120 or w>10 for r,b,w in totals) or any(max(Counter({o:sum(d['legal_ball'] for d in ev if d['over_no']==o) for o in {d['over_no'] for d in ev}}).values(),default=0)>6 for ev in events): excluded['anomalous legal counts']+=1;continue
        if totals[0][0]+1!=m['target_runs'] or (totals[1][0]>=m['target_runs'])!=(m['winner_id']==inns[1]['batting_team_id']): excluded['target/result mismatch']+=1;continue
        if totals[0][1]!=120 and totals[0][2]!=10: excluded['incomplete first innings']+=1;continue
        if totals[1][0]<m['target_runs'] and totals[1][1]!=120 and totals[1][2]!=10: excluded['incomplete chase']+=1;continue
        part=split(m['season']);populations[part].append(m['id'])
        for j,ev in enumerate(events):
            r=b=w=0;kind='score' if j==0 else 'chase'; target=m['target_runs'] if j else None
            label=totals[0][0] if j==0 else int(m['winner_id']==inns[1]['batting_team_id'])
            if kind=='chase': data[kind][part].append((m['id'],features(0,0,0,target),label))
            for d in ev:
                if j==1 and part=='train': distributions[phase(b)][(d['total_runs'],d['team_wicket'],d['legal_ball'])]+=1
                r+=d['total_runs'];b+=d['legal_ball'];w+=d['team_wicket']
                # Each snapshot is after a legal delivery; do not include completed innings or post-win states.
                if d['legal_ball'] and (1<=b<=119 if kind=='chase' else 6<=b<=114) and w<10 and (target is None or r<target):
                    data[kind][part].append((m['id'],features(r,b,w,target),label))
    assert sum(map(len,populations.values()))==len(set().union(*map(set,populations.values())))
    report={'dataset_sha256':hashlib.sha256(DB.read_bytes()).hexdigest(),'python':platform.python_version(),'sklearn':sklearn.__version__,'numpy':np.__version__,'split_seasons':{'train':'2008–2019','validation':'2020–2021','test':'2022–2024'},'eligible_matches':{k:len(v) for k,v in populations.items()},'excluded_from_initial_candidates':dict(excluded),'models':{},'notes':['Only standard decisive matches with complete consistent innings; retrospective quality exclusions limit generalization.','Chase snapshots at start and after legal balls 1–119; score snapshots after legal balls 6–114. Only nonterminal states. Training examples are correlated within matches. Metrics are snapshot-weighted, not independent match observations.','Hyperparameters fixed in advance; validation and test are not used for fitting or tuning.','No team, player, future events or final result inputs. Labels use final outcomes only.','First innings prediction is clipped at current score.']}
    models={};fixtures=[]
    for kind,parts in data.items():
        def arrays(part): return np.array([x for _,x,_ in parts[part]],dtype=float),np.array([y for _,_,y in parts[part]])
        x,y=arrays('train'); scaler=StandardScaler().fit(x); estimator=LogisticRegression(C=1,max_iter=2000,random_state=42) if kind=='chase' else Ridge(alpha=10)
        estimator.fit(scaler.transform(x),y)
        model={'kind':'logistic' if kind=='chase' else 'ridge','features':['runs','balls','wickets','current_run_rate']+(['target','runs_required','required_run_rate'] if kind=='chase' else []),'mean':scaler.mean_.tolist(),'scale':scaler.scale_.tolist(),'coef':estimator.coef_.reshape(-1).tolist(),'intercept':float(np.asarray(estimator.intercept_).reshape(-1)[0])};models[kind]=model
        metrics={}
        for part in ('train','validation','test'):
            x2,y2=arrays(part); predicted=estimator.predict_proba(scaler.transform(x2))[:,1] if kind=='chase' else np.maximum(x2[:,0],estimator.predict(scaler.transform(x2)))
            if kind=='chase':
                base=np.full(len(y2),y.mean()); calibration=[]
                for bucket in range(10):
                    lo=bucket/10; mask=np.minimum((predicted*10).astype(int),9)==bucket
                    if mask.any():calibration.append({'lower':round(float(lo),1),'n':int(mask.sum()),'predicted':float(predicted[mask].mean()),'observed':float(y2[mask].mean())})
                metrics[part]={'snapshots':len(y2),'matches':len({i for i,_,_ in parts[part]}),'brier':brier_score_loss(y2,predicted),'log_loss':log_loss(y2,predicted),'roc_auc':roc_auc_score(y2,predicted),'baseline_brier':brier_score_loss(y2,base),'calibration':calibration}
            else:
                baseline=x2[:,0]*120/x2[:,1]
                metrics[part]={'snapshots':len(y2),'matches':len({i for i,_,_ in parts[part]}),'mae':mean_absolute_error(y2,predicted),'rmse':float(np.sqrt(mean_squared_error(y2,predicted))),'r2':r2_score(y2,predicted),'baseline_mae':mean_absolute_error(y2,baseline)}
            if part=='test':
                for i in np.linspace(0,len(y2)-1,25,dtype=int):fixtures.append({'kind':kind,'features':x2[i].tolist(),'expected':float(predicted[i])})
        report['models'][kind]=metrics
    dump(ROOT/'output/sprint6_match_splits.json',{k:v for k,v in populations.items()});dump(OUT/'models.json',models);dump(OUT/'evaluation.json',report);dump(ROOT/'output/sprint6_model_evaluation.json',report);dump(ROOT/'output/sprint6_prediction_fixtures.json',fixtures)
    dump(OUT/'simulation.json',{k:[{'runs':r,'wicket':w,'legal':b,'count':n} for (r,w,b),n in sorted(v.items())] for k,v in distributions.items()})
    dna={}
    for kind,sql,names in [('batting','SELECT p.id,p.name,b.balls,b.strike_rate,b.average,100.0*b.fours/b.balls,100.0*b.sixes/b.balls,100.0*b.dismissals/b.balls FROM batting_career b JOIN players p ON p.id=b.player_id WHERE b.balls>=300 AND b.dismissals>0 ORDER BY p.id',['strike rate','average','fours per 100 balls','sixes per 100 balls','dismissals per 100 balls']),('bowling','SELECT p.id,p.name,b.balls,b.economy,b.average,b.strike_rate FROM bowling_career b JOIN players p ON p.id=b.player_id WHERE b.balls>=300 AND b.wickets>0 ORDER BY p.id',['economy','average','strike rate'])]:
        rows=db.execute(sql).fetchall(); raw=np.array([list(r)[3:] for r in rows]); z=StandardScaler().fit_transform(raw)
        dna[kind]={'features':names,'minimum_balls':300,'players':[{'id':r[0],'name':r[1],'balls':r[2],'raw':raw[i].tolist(),'vector':z[i].tolist()} for i,r in enumerate(rows)]}
    dump(OUT/'dna.json',dna); db.close()
    print(json.dumps({'eligible':report['eligible_matches'],'excluded':report['excluded_from_initial_candidates'],'test':{k:{a:b for a,b in v['test'].items() if a!='calibration'} for k,v in report['models'].items()},'dna':{k:len(v['players']) for k,v in dna.items()}},indent=2))
if __name__=='__main__':main()
