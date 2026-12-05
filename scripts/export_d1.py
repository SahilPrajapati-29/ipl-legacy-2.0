"""Export a fresh-database SQL snapshot, without SQLite transaction statements.
Use only against a NEW empty database. No remote calls are made here.
"""
import sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
with sqlite3.connect(ROOT/'output/ipl_legacy.db') as db, (ROOT/'output/d1_seed.sql').open('w',encoding='utf-8') as f:
    f.write('PRAGMA defer_foreign_keys=ON;\n')
    # Parents before children; analytics tables have no foreign keys.
    objects=db.execute("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY rowid").fetchall()
    def literal(v):
        if v is None:return 'NULL'
        if isinstance(v,str):return "'"+v.replace("'","''")+"'"
        return str(v)
    for typ,name,sql in objects:
        if typ!='table':continue
        f.write(sql+';\n'); batch=[]
        for row in db.execute(f'SELECT * FROM "{name}"'):
            batch.append('('+','.join(map(literal,row))+')')
            if len(batch)==100:
                f.write(f'INSERT INTO "{name}" VALUES '+','.join(batch)+';\n');batch=[]
        if batch:f.write(f'INSERT INTO "{name}" VALUES '+','.join(batch)+';\n')
    for typ,name,sql in objects:
        if typ!='table':f.write(sql+';\n')
