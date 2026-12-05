"""Verify the private archive and replay the D1 seed in local SQLite (not a remote D1 test)."""
from pathlib import Path
import hashlib, sqlite3, json, re
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output'
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
required=['output/ipl_legacy.db','output/d1_seed.sql','database/schema.sql','database/analytics.sql','data/raw/matches.csv','data/raw/deliveries.csv','apps/web/src/lab-data/models.json','apps/web/src/lab-data/evaluation.json','apps/web/src/lab-data/simulation.json','apps/web/src/lab-data/dna.json','apps/api/src/generated/snapshots.json']
archive=sqlite3.connect(f'{(OUT/"ipl_legacy.db").resolve().as_uri()}?mode=ro',uri=True)
assert archive.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
assert not archive.execute('PRAGMA foreign_key_check').fetchall()
counts={t:archive.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0] for (t,) in archive.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")}
assert counts['matches']==1095 and counts['deliveries']==260920
assert counts['seasons']==17 and counts['players']==741 and counts['teams']==15 and counts['venues']==58
metadata=dict(archive.execute('SELECT * FROM metadata'))
for n in ['matches.csv','deliveries.csv']:
    assert metadata[n+'.sha256']==sha(ROOT/'data/raw'/n),f'Source hash mismatch: {n}'
seed=(OUT/'d1_seed.sql').read_text(encoding='utf-8')
assert not re.search(r'^\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT)\b',seed,re.I|re.M)
# Exporter emits one statement per line except schema/view definitions, whose whole CREATE is small.
stmt=''; maximum=0
for line in seed.splitlines(keepends=True):
    stmt+=line
    if sqlite3.complete_statement(stmt):
        maximum=max(maximum,len(stmt.encode('utf-8')));stmt=''
assert not stmt.strip() and maximum<=100000, f'Oversized D1 statement: {maximum}'
with sqlite3.connect(':memory:') as copy:
    copy.executescript(seed)
    assert copy.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
    assert not copy.execute('PRAGMA foreign_key_check').fetchall()
    for t,n in counts.items():
        assert copy.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]==n, t
    # Compare the exact row content, not only counts. SQL re-export may round-trip floats with minimal representation differences.
    for t in ['matches','deliveries','players','teams','innings','metadata','batting_career','bowling_career']:
        a=archive.execute(f'SELECT * FROM "{t}" ORDER BY 1');b=copy.execute(f'SELECT * FROM "{t}" ORDER BY 1')
        for row1,row2 in zip(a,b,strict=True):
            assert row1==row2,t
archive.close()
snap=json.loads((OUT/'sprint8_snapshots.json').read_text())
assert snap['database_sha256']==sha(OUT/'ipl_legacy.db') and snap['snapshot_sha256']==sha(ROOT/'apps/api/src/generated/snapshots.json')
assert len(json.loads((ROOT/'apps/api/src/generated/snapshots.json').read_text()))==snap['routes']
manifest={'coverage':'2008–2024','counts':counts,'max_sql_statement_bytes':maximum,'snapshots':snap['routes'],'files':{p:sha(ROOT/p) for p in required}}
(OUT/'sprint8_artifact_manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print(f'PASS: SQLite integrity and foreign keys, {len(counts)} table counts, 8 row-by-row table comparisons, {snap["routes"]} snapshots, original CSV hashes.')
print(f'D1 seed max statement: {maximum:,} bytes (local verification only).')
print('Historical DB SHA-256:',manifest['files']['output/ipl_legacy.db'])
print('Snapshot SHA-256:',manifest['files']['apps/api/src/generated/snapshots.json'])
