"""Read-only, parameterized examples for the future API layer."""
import argparse,json,sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def connect(path=ROOT/'output/ipl_legacy.db'):
    db=sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True);db.row_factory=sqlite3.Row;return db
def player(db,name):
    row=db.execute('SELECT p.* FROM players p JOIN player_aliases a ON a.player_id=p.id WHERE a.alias=? COLLATE NOCASE',(name,)).fetchone()
    if not row: raise ValueError('Unknown player')
    result=dict(row)
    for role in ('batting','bowling'):
        r=db.execute(f'SELECT * FROM {role}_career WHERE player_id=?',(row['id'],)).fetchone();result[role]=dict(r) if r else None
    return result
def scorecard(db,match):
    result=[]
    for row in db.execute('SELECT * FROM innings_summary WHERE match_id=? ORDER BY number',(match,)):
        item=dict(row); n=row['innings_id'];item['overs']=f"{row['legal_balls']//6}.{row['legal_balls']%6}"
        for role in ('batting','bowling'):
            item[role]=[dict(r) for r in db.execute(f'SELECT c.*,p.name FROM {role}_scorecard c JOIN players p ON p.id=c.player_id WHERE innings_id=? ORDER BY '+('first_event IS NULL,first_event,player_id' if role=='batting' else 'wickets DESC,runs,player_id'),(n,))]
        result.append(item)
    return result
def matchup(db,batter,bowler):
    a=player(db,batter)['id'];b=player(db,bowler)['id'];return dict(db.execute('SELECT COALESCE(SUM(runs),0) runs,COALESCE(SUM(balls),0) balls,COALESCE(SUM(dismissals),0) dismissals FROM matchups WHERE batter_id=? AND bowler_id=?',(a,b)).fetchone())
if __name__=='__main__':
    ap=argparse.ArgumentParser();sub=ap.add_subparsers(dest='cmd',required=True)
    for cmd,args in [('player',['name']),('scorecard',['match']),('matchup',['batter','bowler'])]:
        p=sub.add_parser(cmd)
        for a in args:p.add_argument(a,type=int if a=='match' else str)
    a=ap.parse_args();db=connect()
    try:print(json.dumps({'player':lambda:player(db,a.name),'scorecard':lambda:scorecard(db,a.match),'matchup':lambda:matchup(db,a.batter,a.bowler)}[a.cmd](),indent=2))
    finally:db.close()
