"""Create a deterministic, data-only, unrestricted SQLite download with adjacent notices."""
from pathlib import Path
import hashlib, json, zipfile
ROOT=Path(__file__).resolve().parents[1]
DEST=ROOT/'apps/web/public/downloads/ipl-legacy-database.zip'
FILES={'ipl_legacy.db':'output/ipl_legacy.db','DATA_LICENSE.md':'DATA_LICENSE.md','DATA_PROVENANCE.md':'docs/DATA_PROVENANCE.md'}
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
DEST.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(DEST,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for name, source in FILES.items():
        info=zipfile.ZipInfo(name,date_time=(2026,12,5,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
        z.writestr(info,(ROOT/source).read_bytes(),compresslevel=9)
with zipfile.ZipFile(DEST) as z:
    assert z.testzip() is None and set(z.namelist())==set(FILES)
    for name, source in FILES.items():
        assert hashlib.sha256(z.read(name)).hexdigest()==sha(ROOT/source)
assert DEST.stat().st_size<25*1024*1024,'Cloudflare static asset exceeds limit'
manifest={'sha256':sha(DEST),'bytes':DEST.stat().st_size,'members':{source:sha(ROOT/source) for source in FILES.values()}}
(ROOT/'output/sprint81_download_manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print('PASS: database download',manifest)
