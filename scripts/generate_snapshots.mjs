import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {openStore} from '../apps/api/src/sqlite.ts';
import * as q from '../apps/api/src/queries.ts';
import * as l from '../apps/api/src/legacy.ts';
import * as a from '../apps/api/src/advanced.ts';
const db=openStore('output/ipl_legacy.db'),empty=new URLSearchParams(),out={};
const add=async(path,value)=>{out['/api/v1'+path]=await value};
try{
 await add('/dashboard',q.dashboard(db));await add('/players',q.players(db,empty));await add('/players?offset=0&q=',q.players(db,empty));await add('/matches',q.matches(db,empty));await add('/matches?offset=0&q=',q.matches(db,empty));await add('/players?limit=50&q=',q.players(db,new URLSearchParams('limit=50')));
 await add('/teams',db.all('SELECT id,name FROM teams ORDER BY name'));await add('/seasons',l.seasons(db));await add('/venues',l.venues(db));await add('/trophies',l.trophies(db));
 for(const [path,fn] of [['scoring-trends',a.trends],['phases',a.phaseStats],['toss',a.toss],['chases',a.chases]]){const data=await fn(db,empty);await add('/analytics/'+path,data);await add('/analytics/'+path+'?from=2008&phase=all&to=2024',data);}
 for(const kind of ['batting','bowling']){const data=await a.records(db,empty,kind);await add('/records/'+kind,data);await add('/records/'+kind+'?kind='+kind,data);}
 for(let year=2008;year<=2024;year++){await add('/seasons/'+year,l.seasonProfile(db,year));await add('/seasons/'+year+'/standings',l.standings(db,year));await add('/seasons/'+year+'/leaderboards',l.leaders(db,year));await add('/seasons/'+year+'/playoffs',l.playoffs(db,year));}
 for(const {id} of await db.all('SELECT id FROM teams')){await add('/teams/'+id,l.teamProfile(db,id));await add('/teams/'+id+'/seasons',l.teamSeasons(db,id))}
 const text=JSON.stringify(out);writeFileSync('apps/api/src/generated/snapshots.json',text+'\n');writeFileSync('output/sprint8_snapshots.json',JSON.stringify({routes:Object.keys(out).length,bytes:Buffer.byteLength(text),database_sha256:createHash('sha256').update(readFileSync('output/ipl_legacy.db')).digest('hex'),snapshot_sha256:createHash('sha256').update(text+'\n').digest('hex')},null,2)+'\n');console.log(`${Object.keys(out).length} precomputed responses, ${Buffer.byteLength(text)} bytes`);
}finally{db.close()}
