import {Missing} from './queries.ts';
import type {Store,Row} from './queries.ts';
export async function matchTimeline(db:Store,id:number){
 const exists=await db.all('SELECT id FROM matches WHERE id=?',[id]);if(!exists.length)throw new Missing('Match not found');
 const rows=await db.all(`SELECT d.*,i.number,p.name batter,b.name bowler,n.name non_striker,x.name dismissed,f.name fielder FROM innings i JOIN deliveries d ON d.innings_id=i.id JOIN players p ON p.id=d.batter_id JOIN players b ON b.id=d.bowler_id JOIN players n ON n.id=d.non_striker_id LEFT JOIN players x ON x.id=d.dismissed_id LEFT JOIN players f ON f.id=d.fielder_id WHERE i.match_id=? ORDER BY i.number,d.event_no`,[id]);
 return {innings: buildTimeline(rows)};
}
export function buildTimeline(rows:Row[]){
 const groups=new Map<number,Row[]>();for(const r of rows){const id=Number(r.innings_id);if(!groups.has(id))groups.set(id,[]);groups.get(id)!.push(r)}
 return [...groups].map(([innings_id,events])=>{
 let runs=0,wickets=0,balls=0; const falls:Row[]=[],partnerships:Row[]=[],overs:Row[]=[],timeline:Row[]=[];let stand:{pair:string;players:string;runs:number;balls:number;start_event:number;end_event:number}|null=null;
 for(let idx=0;idx<events.length;idx++){const e=events[idx],n=Number(e.event_no),pair=[Number(e.batter_id),Number(e.non_striker_id)].sort((a,b)=>a-b).join(':');
 if(stand&&stand.pair!==pair){partnerships.push({...stand,end_reason:'pair changed'});stand=null}
 if(!stand)stand={pair,players:`${e.batter} / ${e.non_striker}`,runs:0,balls:0,start_event:n,end_event:n};
 runs+=Number(e.total_runs);balls+=Number(e.legal_ball);wickets+=Number(e.team_wicket);stand.runs+=Number(e.total_runs);stand.balls+=Number(e.legal_ball);stand.end_event=n;
 timeline.push({...e,score:runs,wickets,balls});
 if(Number(e.team_wicket)){falls.push({event_no:n,score:runs,wickets,balls,dismissed:e.dismissed,dismissal_kind:e.dismissal_kind});partnerships.push({...stand,end_reason:'wicket'});stand=null}
 if(idx===events.length-1||events[idx+1].over_no!==e.over_no)overs.push({over_no:e.over_no,balls,runs,wickets,run_rate:balls?runs*6/balls:null});
 }
 if(stand)partnerships.push({...stand,end_reason:'innings ended'});
 return {innings_id,number:Number(events[0].number),events:timeline,falls,partnerships,overs};
 });
}
export async function recentForm(db:Store,id:number){if(!(await db.all('SELECT id FROM players WHERE id=?',[id])).length)throw new Missing('Player not found');
 const batting=await db.all(`SELECT m.id match_id,m.match_date,m.season,t.name opposition,b.runs,b.balls,b.dismissals FROM batting_scorecard b JOIN innings i ON i.id=b.innings_id JOIN matches m ON m.id=i.match_id JOIN teams t ON t.id=i.bowling_team_id WHERE b.player_id=? AND i.number<=2 ORDER BY m.match_date DESC,m.id DESC,i.number DESC LIMIT 10`,[id]);
 const bowling=await db.all(`SELECT m.id match_id,m.match_date,m.season,t.name opposition,b.runs,b.balls,b.wickets FROM bowling_scorecard b JOIN innings i ON i.id=b.innings_id JOIN matches m ON m.id=i.match_id JOIN teams t ON t.id=i.batting_team_id WHERE b.player_id=? AND i.number<=2 ORDER BY m.match_date DESC,m.id DESC,i.number DESC LIMIT 10`,[id]);return {batting,bowling};}
