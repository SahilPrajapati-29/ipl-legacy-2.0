import type {Store,Value,Row} from './queries.ts';

// Separate, writable quota database. The cricket database stays read-only in application code.
export const edgeBudgetSchema=`CREATE TABLE IF NOT EXISTS edge_daily_budget(day TEXT PRIMARY KEY, requests INTEGER NOT NULL CHECK(requests>=0), units INTEGER NOT NULL CHECK(units>=0));`;
export const reserveEdgeSQL=`INSERT INTO edge_daily_budget(day,requests,units) VALUES (?,1,?) ON CONFLICT(day) DO UPDATE SET requests=requests+1,units=units+excluded.units WHERE requests < ? AND units+excluded.units <= ? RETURNING requests,units`;
// Release unused estimated units only after successful metered work. Failures keep their reservation.
export const settleEdgeSQL=`UPDATE edge_daily_budget SET units=MAX(0,units+?) WHERE day=?`;
export const MAX_DAILY_UNITS=3_500_000, MAX_DAILY_REQUESTS=600, MAX_QUERY_COUNT=32, MAX_REQUEST_ROWS=1_200_000;
export class ProductionLimit extends Error { readonly status:429|503; constructor(message:string,status:429|503=503){super(message);this.status=status} }
export type D1Result={results:Row[];meta?:{rows_read?:number;rows_written?:number}};
export interface D1Statement {bind(...args:Value[]):D1Statement;all():Promise<D1Result>;first():Promise<Row|null>;run():Promise<unknown>}
export interface D1 {prepare(sql:string):D1Statement}
export interface EdgeEnv {DB?:D1;AI_BUDGET?:D1;ASSETS?:{fetch(request:Request):Promise<Response>};EDGE_RATE?:{limit(input:{key:string}):Promise<{success:boolean}>};PUBLIC_SITE_ENABLED?:string;DATA_RIGHTS_CONFIRMED?:string;PUBLIC_ORIGIN?:string;INDEXING_ENABLED?:string;DATA_VERSION?:string;EDGE_DAILY_UNITS?:string;EDGE_DAILY_REQUESTS?:string;[key:string]:unknown}
export interface EdgeContext {waitUntil(task:Promise<unknown>):void}
export interface EdgeCache {match(request:Request):Promise<Response|undefined>;put(request:Request,response:Response):Promise<void>}
export const pagePaths=['/','/matches','/players','/teams','/teams/head-to-head','/seasons','/venues','/trophy-cabinet','/analytics','/analytics/compare','/analytics/matchups','/analytics/records','/analytics/phases','/analytics/trends','/analytics/toss','/analytics/chases','/analytics/consistency','/lab','/lab/replay','/lab/chase','/lab/score-predictor','/lab/simulator','/lab/player-dna','/lab/models','/ai','/ai/examples','/ai/methodology','/about'] as const;
export const knownPage=(path:string)=>pagePaths.some(x=>x===path)||/^\/(players|matches|teams|venues|seasons)\/\d+$/.test(path)||/^\/lab\/replay\/\d+$/.test(path);
// Only pages with a useful general landing experience are indexable; filter and ID URLs are noindex.
export const indexablePaths=['/','/matches','/players','/teams','/seasons','/venues','/trophy-cabinet','/analytics','/lab','/lab/models','/about','/ai/methodology'] as const;
const allowedIndex=(path:string)=>indexablePaths.some(x=>x===path);
const publicReady=(env:EdgeEnv)=>env.PUBLIC_SITE_ENABLED==='true'&&env.DATA_RIGHTS_CONFIRMED==='true';
export function originOf(env:EdgeEnv):string|null{try{const u=new URL(String(env.PUBLIC_ORIGIN??''));return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:null}catch{return null}}
const json=(error:string,status:number,extra:HeadersInit={})=>new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra}});
export function secure(response:Response,request:Request,index=false):Response{const h=new Headers(response.headers);h.set('X-Content-Type-Options','nosniff');h.set('X-Frame-Options','DENY');h.set('Referrer-Policy','no-referrer');h.set('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");if(new URL(request.url).protocol==='https:')h.set('Strict-Transport-Security','max-age=31536000');if(!index)h.set('X-Robots-Tag','noindex, nofollow');else h.delete('X-Robots-Tag');return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h})}
export function validUrl(u:URL){if(u.href.length>2048||u.pathname.length>256)return false;const seen=new Set<string>();for(const [k,v] of u.searchParams){if(seen.has(k)||k.length>32||v.length>180||seen.size>=16)return false;seen.add(k)}return true}
const publicGetPaths=/^\/api\/v1\/(?:dashboard|players(?:\/\d+(?:\/form)?)?|matches(?:\/\d+(?:\/timeline)?)?|teams(?:\/(?:head-to-head|\d+(?:\/(?:seasons|players))?))?|seasons(?:\/\d+(?:\/(?:standings|leaderboards|playoffs))?)?|venues(?:\/\d+)?|trophies|analytics\/(?:compare|matchups|scoring-trends|toss|chases|phases|consistency)|records\/(?:batting|bowling))$/;
export function cacheEligible(request:Request){const u=new URL(request.url);return request.method==='GET'&&publicGetPaths.test(u.pathname)&&!u.searchParams.get('q')?.trim()&&!request.headers.has('Authorization')&&!request.headers.has('Cookie')&&validUrl(u)}
export function canonicalKey(request:Request,version:string){const u=new URL(request.url);u.searchParams.sort();u.searchParams.set('__ipl_cache_version',version);return new Request(u.toString(),{method:'GET'})}
// A conservative admission estimate, not a Cloudflare billing measurement. Actual meta.rows_read is recorded separately.
export function admissionUnits(u:URL){const p=u.pathname,q=u.searchParams;if(p==='/api/v1/ai/ask')return 650_000;
 if(p.endsWith('/dashboard'))return 300_000;
 if(/\/analytics\/(compare|phases|scoring-trends)$/.test(p))return 700_000;
 if(/\/records\/(batting|bowling)$/.test(p)){const raw=(q.get('phase')??'all')!=='all'||q.has('venue')||q.has('opposition')||q.has('innings')||q.get('metric')==='dot_pct';return raw?700_000:12_000}
 if(/\/analytics\/(matchups|consistency)$/.test(p)||/^\/api\/v1\/(teams|venues)\/\d+$/.test(p))return 90_000;
 if(p.endsWith('/timeline')||/^\/api\/v1\/matches\/\d+$/.test(p))return 35_000;
 if(p.endsWith('/search')||p.endsWith('/players')||p.endsWith('/matches'))return 20_000;
 return 12_000;
}
const bounded=(v:unknown,max:number)=>{const n=Number(v);return Number.isInteger(n)&&n>0?Math.min(n,max):max};
export async function reserveEdge(db:D1,day:string,units:number,dailyUnits:number,dailyRequests:number){if(units>dailyUnits)return false;return !!await db.prepare(reserveEdgeSQL).bind(day,units,dailyRequests,dailyUnits).first()}
export function meteredStore(db:D1):{store:Store;usage:{queries:number;rows:number;failed:boolean;complete:boolean}}{const usage={queries:0,rows:0,failed:false,complete:true};const store:Store={async all(sql,args=[]){if(usage.failed||++usage.queries>MAX_QUERY_COUNT||usage.rows>=MAX_REQUEST_ROWS){usage.failed=true;throw new ProductionLimit('Query budget reached. Try a narrower filter.',429)}try{const r=await db.prepare(sql).bind(...args).all();const read=r.meta?.rows_read;if(typeof read==='number'&&Number.isFinite(read)&&read>=0)usage.rows+=read;else usage.complete=false;if(usage.rows>MAX_REQUEST_ROWS){usage.failed=true;throw new ProductionLimit('Query budget reached. Try a narrower filter.',429)}return r.results}catch(e){usage.failed=true;if(e instanceof ProductionLimit)throw e;throw new ProductionLimit('Historical database temporarily unavailable. Try again later.')}}};return {store,usage}}
function publicHtml(title:string,message:string,status:number){return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | IPL Legacy</title><main><h1>${title}</h1><p>${message}</p></main></html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})}
const quotaResponse=()=>json('Daily service budget reached. Cached historical pages may still be available. Try again after 00:00 UTC.',429,{'Retry-After':String(Math.max(1,Math.ceil((Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z')+86400000-Date.now())/1000)))});
const unavailable=()=>json('Production service temporarily unavailable. Please try again later.',503,{'Retry-After':'60'});
const isApi=(p:string)=>p==='/api'||p.startsWith('/api/');
const freeMeta=new Set(['/api/v1/health','/api/v1/ai/status','/api/v1/ai/capabilities']);
export type Handler=(request:Request,env:EdgeEnv,context:EdgeContext)=>Promise<Response>|Response;
// Snapshot values are generated from the same Store functions, and versioned with the database.
export function createProductionHandler(app:Handler,snapshots:Record<string,unknown>,getCache:()=>EdgeCache|undefined=()=>undefined):Handler{return async(request,env,ctx)=>{const u=new URL(request.url),path=u.pathname,api=isApi(path);const send=(r:Response,index=false)=>secure(r,request,index);const origin=originOf(env);const index=env.INDEXING_ENABLED==='true'&&origin===u.origin&&allowedIndex(path)&&!u.search;
 // Check before serving *any* asset, cache entry or model JSON. Default deny.
 if(!publicReady(env))return send(path==='/robots.txt'?new Response('User-agent: *\nDisallow: /\n',{headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}}):api?json('Public release is disabled until dataset redistribution permission is confirmed.',503):publicHtml('Release not public','The IPL Legacy archive is not yet authorized for public redistribution.',503));
 if(!validUrl(u))return send(api?json('Invalid or oversized URL.',400):publicHtml('Invalid request','Please open a valid archive link.',400));
 if(path==='/robots.txt'||path==='/sitemap.xml'){if(!['GET','HEAD'].includes(request.method))return send(json('Method not allowed',405));const on=env.INDEXING_ENABLED==='true'&&origin===u.origin;const body=path==='/robots.txt'?(on?`User-agent: *\nDisallow: /api/\nDisallow: /ai$\nDisallow: /ai?\nSitemap: ${origin}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n'):on?`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexablePaths.map(p=>`<url><loc>${origin}${p}</loc></url>`).join('')}</urlset>`:'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>';return send(new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':path==='/robots.txt'?'text/plain; charset=utf-8':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}}),on)}
 // Exact static download path: never fall back to SPA HTML, never touch D1 or AI quotas.
 if(path==='/downloads/ipl-legacy-database.zip'){
  if(!['GET','HEAD'].includes(request.method))return send(json('Method not allowed',405,{'Allow':'GET, HEAD'}));
  if(!env.ASSETS)return send(unavailable());
  try{const r=await env.ASSETS.fetch(request);if(![200,206,304,416].includes(r.status)||((r.status===200||r.status===206)&&r.headers.get('Content-Type')?.includes('text/html')))return send(publicHtml('Download unavailable','Please retry shortly.',503));const h=new Headers(r.headers);h.set('Content-Type','application/zip');h.set('Content-Disposition','attachment; filename="ipl-legacy-database.zip"');return send(new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers:h}));}catch{return send(unavailable())}
 }
 if(!api){if(!['GET','HEAD'].includes(request.method))return send(json('Method not allowed',405));if(!env.ASSETS)return send(publicHtml('Service unavailable','Frontend assets are not configured.',503));try{const route=path==='/'||knownPage(path);const asset=path.startsWith('/assets/')||path==='/favicon.svg'||path==='/manifest.webmanifest';const r=await env.ASSETS.fetch(asset?request:new Request(new URL('/',u),{method:request.method,headers:{'Accept':'text/html'}}));if(!route&&!asset)return send(new Response(r.body,{status:404,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));return send(r,index)}catch{return send(publicHtml('Service unavailable','Please retry shortly.',503))}}
 // Public historical GETs and the one AI POST only. No cross-origin writes or generic proxying.
 if(request.method!=='GET'&&!(request.method==='POST'&&path==='/api/v1/ai/ask'))return send(json('Method not allowed',405,{'Allow':path==='/api/v1/ai/ask'?'POST':'GET'}));
 if(request.method==='POST'){const o=request.headers.get('Origin');if((o&&o!==u.origin)||request.headers.get('Sec-Fetch-Site')==='cross-site')return send(json('Cross-origin requests are not allowed.',403));if(Number(request.headers.get('Content-Length')??0)>16384)return send(json('Request too large',413))}
 // Rate limiter is approximate, per Cloudflare location; D1 reservation is global per database.
 if(!env.EDGE_RATE)return send(unavailable());try{const ip=request.headers.get('CF-Connecting-IP')||'unknown';const r=await env.EDGE_RATE.limit({key:ip});if(!r.success)return send(json('Too many requests. Try again in a minute.',429,{'Retry-After':'60'}))}catch{return send(unavailable())}
 if(freeMeta.has(path)){try{return send(await app(request,env,ctx))}catch{return send(unavailable())}}
 if(!publicGetPaths.test(path)&&path!=='/api/v1/search'&&path!=='/api/v1/ai/ask')return send(json('Not found',404));
 const canCache=cacheEligible(request),version=String(env.DATA_VERSION??'archive-2024-s8'),key=canonicalKey(request,version);let cache:EdgeCache|undefined;try{cache=canCache?getCache():undefined;const hit=cache&&await cache.match(key);if(hit){const h=new Headers(hit.headers);h.set('X-IPL-Cache','HIT');h.set('X-IPL-DB-Queries','0');h.set('X-IPL-DB-Rows','0');return send(new Response(hit.body,{status:hit.status,headers:h}))}}catch{/* Cache failure must not bypass the database budget. */}
 // Default immutable snapshots avoid database reads even on a cold edge location.
 const sorted=new URLSearchParams(u.search);sorted.sort();const snapshotKey=path+(sorted.size?'?'+sorted.toString():'');
 if(canCache&&Object.hasOwn(snapshots,snapshotKey)){return send(new Response(JSON.stringify(snapshots[snapshotKey]),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300, s-maxage=86400','X-IPL-Cache':'SNAPSHOT','X-IPL-DB-Queries':'0','X-IPL-DB-Rows':'0'}}))}
 if(!env.AI_BUDGET||!env.DB)return send(unavailable());const day=new Date().toISOString().slice(0,10),units=admissionUnits(u);try{if(!await reserveEdge(env.AI_BUDGET,day,units,bounded(env.EDGE_DAILY_UNITS,MAX_DAILY_UNITS),bounded(env.EDGE_DAILY_REQUESTS,MAX_DAILY_REQUESTS)))return send(quotaResponse())}catch{return send(unavailable())}
 const {store,usage}=meteredStore(env.DB);let response:Response;try{response=await app(request,{...env,__store:store,...(path==='/api/v1/ai/ask'&&request.headers.get('X-IPL-AI-Consent')!=='yes'?{AI_ENABLED:'false'}:{})},ctx)}catch{response=unavailable()}
 // Wait for accounting before returning. A failed accounting write fails closed for this result.
 const actual=usage.rows+1000;const settled=usage.complete&&!usage.failed&&response.status===200?actual:Math.max(units,actual);if(settled!==units){try{await env.AI_BUDGET.prepare(settleEdgeSQL).bind(settled-units,day).run()}catch{return send(unavailable())}}
 if(usage.failed&&response.status>=500)return send(unavailable());
 const h=new Headers(response.headers);h.set('X-IPL-Cache',canCache?'MISS':'BYPASS');h.set('X-IPL-DB-Queries',String(usage.queries));h.set('X-IPL-DB-Rows',usage.complete?String(usage.rows):'unknown');
 const ok=canCache&&response.status===200&&h.get('Content-Type')?.includes('application/json')&&!h.has('Set-Cookie');h.set('Cache-Control',ok?'public, max-age=300, s-maxage=86400':'no-store');const final=new Response(response.body,{status:response.status,headers:h});if(ok&&cache){const copy=final.clone();ctx.waitUntil(cache.put(key,copy).catch(()=>{}))}return send(final)
 }};
