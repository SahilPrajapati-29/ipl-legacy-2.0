// Low-volume live HTTP checks. Run only against your own local or authorized deployed site.
import assert from 'node:assert/strict';
const args=process.argv.slice(2),base=new URL(args.find(x=>!x.startsWith('--'))??'http://localhost:5173');
if(!['http:','https:'].includes(base.protocol)||base.username||base.password||base.pathname!=='/'||base.search||base.hash)throw Error('Provide only your site origin, e.g. http://127.0.0.1:8790');
const production=args.includes('--production'),gate=args.includes('--expect-gated');
let passed=0;const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function get(path,init={}){return fetch(new URL(path,base),{...init,redirect:'manual',signal:AbortSignal.timeout(20000)})}
function security(r){if(!production)return;assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.equal(r.headers.get('x-frame-options'),'DENY');assert.equal(r.headers.get('referrer-policy'),'no-referrer');assert.match(r.headers.get('content-security-policy')??'',/frame-ancestors 'none'/);if(base.protocol==='https:')assert.ok(r.headers.get('strict-transport-security'))}
async function check(name,fn){await fn();passed++;console.log('PASS '+name);if(production)await delay(2200)}
const json=async(path,validate,init={})=>{const r=await get('/api/v1'+path,init);security(r);assert.equal(r.status,200,`${path}: ${r.status}`);assert.match(r.headers.get('content-type')??'',/application\/json/);const v=await r.json();validate(v,r)};
try{
 if(gate){await check('release gate',async()=>{for(const p of ['/','/api/v1/dashboard','/assets/lab.js','/downloads/ipl-legacy-database.zip']){const r=await get(p);assert.equal(r.status,503,p);assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow')}assert.match(await (await get('/robots.txt')).text(),/Disallow: \//)});console.log(`${passed} gated smoke check passed`);process.exit(0)}
 await check('HTML and static assets',async()=>{const r=await get('/');assert.equal(r.status,200);security(r);const text=await r.text();assert.match(text,/IPL Legacy/);if(production){const js=text.match(/<script[^>]+src="([^\"]+\.js)"/);assert.ok(js,'Vite production bundle not found');const asset=await get(js[1]);assert.equal(asset.status,200);security(asset);assert.match(asset.headers.get('content-type')??'',/javascript/)}});
 await check('database download and notices route',async()=>{const r=await get('/downloads/ipl-legacy-database.zip',{method:'HEAD'});assert.equal(r.status,200);assert.doesNotMatch(r.headers.get('content-type')??'',/text\/html/);if(production){security(r);assert.match(r.headers.get('content-disposition')??'',/attachment/)}const about=await get('/about');assert.equal(about.status,200)});
 await check('health',()=>json('/health',v=>assert.equal(v.status,'ok')));
 await check('dashboard and snapshot counts',()=>json('/dashboard',(v,r)=>{assert.equal(v.counts.matches,1095);assert.equal(v.counts.deliveries,260920);assert.equal(v.counts.players,741);if(production)assert.equal(r.headers.get('x-ipl-cache'),'SNAPSHOT')}));
 await check('historical player and profile',()=>json('/players/713',v=>assert.equal(v.batting.runs,8004)));
 await check('first IPL match',()=>json('/matches/335982',v=>assert.deepEqual(v.innings.slice(0,2).map(x=>x.runs),[222,82])));
 await check('timeline',()=>json('/matches/335982/timeline',v=>assert.equal(v.innings[0].events.at(-1).score,222)));
 await check('franchise and season snapshots',async()=>{await json('/teams/1',v=>assert.equal(v.titles.length,5));await json('/seasons/2024',v=>assert.ok(v.profile));await json('/trophies',v=>assert.equal(v.length,17))});
 await check('advanced analytics snapshot',()=>json('/records/batting',v=>assert.equal(v.items[0].runs,8004)));
 await check('AI status and tool count',async()=>{await json('/ai/status',(v,r)=>{assert.equal(typeof v.enabled,'boolean');assert.equal(r.headers.get('cache-control'),'no-store')});await json('/ai/capabilities',v=>assert.equal(v.length,19))});
 // Structured tool + no consent: never consumes Gemini quota.
 await check('grounded AI and prediction parity without provider',()=>json('/ai/ask',(v,r)=>{assert.equal(v.mode,'local');assert.equal(r.headers.get('cache-control'),'no-store');const estimate=v.evidence[0].data.win_probability;assert.ok(Math.abs(estimate-0.7748)<0.001)}, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:'Explain this chase',language:'en',tool:{name:'explain_chase',args:{target:190,runs:145,balls:90,wickets:4}}})}));
 await check('validation and unknown API path',async()=>{const r=await get('/api/v1/players?limit=0');assert.equal(r.status,400);security(r);assert.equal((await get('/api/v1/no-such-endpoint')).status,404)});
 if(production){await check('SPA deep link and genuine unknown page',async()=>{assert.equal((await get('/lab/replay/335982')).status,200);assert.equal((await get('/unknown-s8-page')).status,404)});await check('robots and sitemap policy',async()=>{const r=await get('/robots.txt');assert.equal(r.status,200);const text=await r.text();assert.match(text,/User-agent: \*/);const s=await get('/sitemap.xml');assert.equal(s.status,200);assert.match(await s.text(),/<urlset/)});await check('cross-origin AI request blocked',async()=>{const r=await get('/api/v1/ai/ask',{method:'POST',headers:{Origin:'https://untrusted.invalid','Content-Type':'application/json'},body:'{}'});assert.equal(r.status,403)});}
 console.log(`PASS: ${passed} smoke checks against ${base.origin}. No external Gemini request made.`);
}catch(e){console.error(`FAIL after ${passed} checks: ${e.message}`);process.exitCode=1}
