import {envConfig} from './ai.ts';
import {reserveSQL} from './ai-budget.ts';
import {createApp} from './app.ts';
import {createProductionHandler,type EdgeEnv,type EdgeContext,type EdgeCache} from './production.ts';
import type {Store} from './queries.ts';
import snapshots from './generated/snapshots.json' with {type:'json'};
const app=createApp(env=>{if(!env.__store)throw Error('Missing metered store');return env.__store as Store},env=>envConfig(env,env?.AI_BUDGET?async(day,limit)=>!!(await env.AI_BUDGET.prepare(reserveSQL).bind(day,limit).first()):undefined));
const handler=createProductionHandler((request,env,ctx)=>app.fetch(request,env,ctx as any),snapshots,()=> (globalThis.caches as unknown as {default?:EdgeCache})?.default);
export default {fetch(request:Request,env:EdgeEnv,ctx:EdgeContext){return handler(request,env,ctx)}};
