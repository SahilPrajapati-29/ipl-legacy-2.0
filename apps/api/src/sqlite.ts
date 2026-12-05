import { DatabaseSync } from 'node:sqlite';
import type { Store, Value } from './queries.ts';
export function openStore(path: string): Store & {close():void} {const db=new DatabaseSync(path,{readOnly:true});return {async all(sql:string,args:Value[]=[]){return db.prepare(sql).all(...args)},close(){db.close()}};}
