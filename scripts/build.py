"""Build a fresh SQLite database atomically from the original CSVs; no dependencies."""
import argparse, csv, hashlib, json, sqlite3, sys
from pathlib import Path
from collections import defaultdict
from cricket_rules import flags, parse_overs
ROOT=Path(__file__).resolve().parents[1]
TEAM_ALIASES={'Delhi Daredevils':'Delhi Capitals','Kings XI Punjab':'Punjab Kings','Royal Challengers Bangalore':'Royal Challengers Bengaluru','Rising Pune Supergiants':'Rising Pune Supergiant'}
# Conservative curated aliases from original script; no fuzzy identity merges.
PLAYER_ALIASES={'V Kohli':'Virat Kohli','RG Sharma':'Rohit Sharma','JJ Bumrah':'Jasprit Bumrah','YS Chahal':'Yuzvendra Chahal','BB McCullum':'Brendon McCullum','DA Warner':'David Warner','CH Gayle':'Chris Gayle','SK Raina':'Suresh Raina','SL Malinga':'Lasith Malinga','KD Karthik':'Dinesh Karthik','S Dhawan':'Shikhar Dhawan','SR Tendulkar':'Sachin Tendulkar','G Gambhir':'Gautam Gambhir','RA Jadeja':'Ravindra Jadeja','HH Pandya':'Hardik Pandya','JC Buttler':'Jos Buttler','F du Plessis':'Faf du Plessis','AD Russell':'Andre Russell','SP Narine':'Sunil Narine','B Kumar':'Bhuvneshwar Kumar','SA Yadav':'Suryakumar Yadav','RR Pant':'Rishabh Pant','SV Samson':'Sanju Samson','RD Gaikwad':'Ruturaj Gaikwad','YBK Jaiswal':'Yashasvi Jaiswal'}
def clean(v): return None if v is None or v.strip() in ('','NA') else v.strip()
def integer(v): return int(v) if clean(v) is not None else None
def read(path):
    with path.open(encoding='utf-8-sig',newline='') as f:
        yield from csv.DictReader(f)
def build(raw, dest):
    dest.parent.mkdir(parents=True,exist_ok=True); tmp=dest.with_suffix('.building'); tmp.unlink(missing_ok=True)
    db=sqlite3.connect(tmp); db.execute('PRAGMA foreign_keys=ON')
    try:
        db.executescript((ROOT/'database/schema.sql').read_text())
        matches=list(read(raw/'matches.csv')); deliveries=list(read(raw/'deliveries.csv'))
        player_names=set(); team_names=set(); venues=set()
        for r in matches:
            player_names.add(clean(r['player_of_match'])); venues.add(clean(r['venue']))
            team_names.update(clean(r[k]) for k in ('team1','team2','toss_winner','winner'))
        for r in deliveries:
            player_names.update(clean(r[k]) for k in ('batter','bowler','non_striker','player_dismissed','fielder'))
            team_names.update(clean(r[k]) for k in ('batting_team','bowling_team'))
        def dimension(names, mapping, table, alias_table=None):
            names.discard(None); canonical={n:mapping.get(n,n) for n in names}; ids={n:i for i,n in enumerate(sorted(set(canonical.values())),1)}
            db.executemany(f'INSERT INTO {table} VALUES (?,?)',[(i,n) for n,i in ids.items()]); result={n:ids[v] for n,v in canonical.items()}; result.update(ids)
            if alias_table: db.executemany(f'INSERT INTO {alias_table} VALUES (?,?)',sorted(result.items()))
            return defaultdict(lambda:None,{**result,None:None})
        p=dimension(player_names,PLAYER_ALIASES,'players','player_aliases'); t=dimension(team_names,TEAM_ALIASES,'teams','team_aliases'); v=dimension(venues,{},'venues')
        # IPL 2020/21 label belongs to 2020; derive slash label from known season mapping, not date alone.
        season_map={'2007/08':2008,'2009/10':2010,'2020/21':2020}
        year=lambda r: season_map[r['season']] if r['season'] in season_map else int(r['season'])
        db.executemany('INSERT INTO seasons VALUES (?,?)',sorted({(year(r),r['season']) for r in matches}))
        for r in matches:
            db.execute('INSERT INTO matches VALUES ('+','.join('?'*20)+')',(int(r['id']),year(r),r['date'],r['match_type'],clean(r['city']),v[clean(r['venue'])],t[clean(r['team1'])],t[clean(r['team2'])],t[clean(r['toss_winner'])],clean(r['toss_decision']),t[clean(r['winner'])],r['result'],integer(r['result_margin']),integer(r['target_runs']),parse_overs(clean(r['target_overs'])),int(r['super_over']=='Y'),clean(r['method']),p[clean(r['player_of_match'])],clean(r['umpire1']),clean(r['umpire2'])))
        deliveries.sort(key=lambda r:tuple(int(r[k]) for k in ('match_id','inning','over','ball')))
        innings={}; sequence=defaultdict(int); rows=[]
        for n,r in enumerate(deliveries,1):
            key=(int(r['match_id']),int(r['inning'])); teams=(t[r['batting_team']],t[r['bowling_team']])
            if key not in innings:
                innings[key]=(len(innings)+1,teams); db.execute('INSERT INTO innings VALUES (?,?,?,?,?)',(innings[key][0],*key,*teams))
            iid,expected=innings[key]
            if teams!=expected: raise ValueError(f'Inconsistent teams: {key}')
            sequence[iid]+=1; br,er,tr=(int(r[k]) for k in ('batsman_runs','extra_runs','total_runs')); extra=r['extras_type']; w=int(r['is_wicket']); kind=clean(r['dismissal_kind']); dismissed=p[clean(r['player_dismissed'])]
            if bool(dismissed)!=bool(w): raise ValueError(f'Inconsistent dismissal: {key}')
            rows.append((n,iid,sequence[iid],int(r['over']),int(r['ball']),p[r['batter']],p[r['bowler']],p[r['non_striker']],br,er,tr,extra,w,dismissed,kind,p[clean(r['fielder'])],*flags(br,er,extra,w,kind)))
        db.executemany('INSERT INTO deliveries VALUES ('+','.join('?'*21)+')',rows)
        for f in ('matches.csv','deliveries.csv'):
            db.execute('INSERT INTO metadata VALUES (?,?)',(f+'.sha256',hashlib.sha256((raw/f).read_bytes()).hexdigest()))
        db.execute('INSERT INTO metadata VALUES (?,?)',('schema_version','1'))
        db.commit(); db.executescript((ROOT/'database/analytics.sql').read_text()); db.commit()
        assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok'; assert not db.execute('PRAGMA foreign_key_check').fetchall()
        db.close(); tmp.replace(dest)
        print(f'Built {dest}: {len(matches):,} matches, {len(deliveries):,} deliveries')
    except BaseException:
        db.close(); tmp.unlink(missing_ok=True); raise
if __name__=='__main__':
    ap=argparse.ArgumentParser(); ap.add_argument('--raw',type=Path,default=ROOT/'data/raw'); ap.add_argument('--db',type=Path,default=ROOT/'output/ipl_legacy.db'); a=ap.parse_args(); build(a.raw,a.db)
