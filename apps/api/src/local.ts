import {DatabaseSync} from 'node:sqlite';
import {envConfig} from './ai.ts';
import {budgetSchema,reserveSQL} from './ai-budget.ts';
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { openStore } from './sqlite.ts';
const db=openStore(process.env.IPL_DB??'output/ipl_legacy.db');const budgetDb=new DatabaseSync('output/ai_budget.db');budgetDb.exec(budgetSchema);const app=createApp(()=>db,()=>envConfig(process.env,async(day,limit)=>!!budgetDb.prepare(reserveSQL).get(day,limit)));serve({fetch:app.fetch,port:8787,hostname:'127.0.0.1'},()=>console.log('IPL Legacy API: http://localhost:8787/api/v1/health'));
