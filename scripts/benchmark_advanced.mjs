// Run from repository root: node --experimental-strip-types scripts/benchmark_advanced.mjs
import {performance} from 'node:perf_hooks';
import {openStore} from '../apps/api/src/sqlite.ts';
import * as a from '../apps/api/src/advanced.ts';
const db=openStore('output/ipl_legacy.db');
try {
 console.log('Local SQLite benchmark, Node',process.version,'(not D1 billing or remote latency)');
 for(const table of ['deliveries','batting_season','bowling_season','matchups']) console.log(table,(await db.all(`SELECT COUNT(*) n FROM ${table}`))[0].n);
 const scenarios=[['batting records fast',a.records,'min_balls=100','batting'],['batting records raw (dot ranking)',a.records,'metric=dot_pct&min_balls=100','batting'],['bowling records fast',a.records,'min_balls=100','bowling'],['filtered phase records',a.records,'from=2018&to=2024&phase=death&metric=strike_rate&min_balls=200','batting'],['player comparison',a.compare,'a=713&b=659'],['matchup',a.matchup,'batter=713&bowler=1'],['scoring trends',a.trends,''],['phase analytics',a.phaseStats,''],['toss',a.toss,''],['chases',a.chases,''],['consistency',a.consistency,'player=713']];
 for(const [label,fn,q,kind] of scenarios){let queries=[];const tracking={all(sql,args=[]){queries.push({sql,args});return db.all(sql,args)}};await fn(tracking,new URLSearchParams(q),kind);const captured=queries;const timings=[];for(let i=0;i<5;i++){let start=performance.now();await fn(db,new URLSearchParams(q),kind);timings.push(performance.now()-start)}timings.sort((x,y)=>x-y);console.log(`\n${label}: median ${timings[2].toFixed(2)} ms, 5 warm runs, ${captured.length} SQL statements`);for(const {sql,args} of captured){for(const r of await db.all('EXPLAIN QUERY PLAN '+sql,args))console.log('  '+r.detail)}}
} finally {db.close()}
