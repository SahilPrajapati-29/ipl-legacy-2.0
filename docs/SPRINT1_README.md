# IPL Legacy 2.0 — Sprint 1

Working offline data foundation for an IPL historical analytics website. Python 3.10+ (standard library only), SQLite, no accounts, API keys, MySQL, pip packages or paid services needed. Windows commands below work in PowerShell after extracting this archive.

## Run locally

```powershell
python scripts/build.py
python scripts/validate.py
python -m unittest discover -s tests -v
python scripts/query.py player "Virat Kohli"
python scripts/query.py matchup "V Kohli" "JJ Bumrah"
python scripts/query.py scorecard 335982
python scripts/export_d1.py
```

If Windows uses the Python launcher, substitute `py -3` for `python`. A built database and SQL snapshot are included; rebuilding is optional. `build.py` creates a temporary database and replaces the destination only after successful validation. Do not run two rebuilds concurrently. `query.py` opens the finished DB in read-only mode.

## Files
- `data/raw`: unchanged input CSVs; private until licence verified.
- `database/schema.sql`: relational tables, constraints, indexes.
- `database/analytics.sql`: aggregate tables and views built from raw events.
- `scripts/cricket_rules.py`: centralized event scoring.
- `scripts/build.py`, `validate.py`, `query.py`, `export_d1.py`: offline build, validation, sample read-only queries and SQL export.
- `output/ipl_legacy.db`: populated SQLite database; open in DB Browser for SQLite or any SQLite client.
- `output/d1_seed.sql`: SQL snapshot for a new empty D1 database.
- `output/validation.json`, `test_results.txt`: executed verification results.
- `docs/AUDIT.md`: old code review, methodology and remaining limitations.

## Cloudflare D1 (later; optional)
No cloud resources have been created. After verifying data rights, use a free Cloudflare account and a new database. See https://developers.cloudflare.com/d1/best-practices/import-export-data/ and https://developers.cloudflare.com/d1/platform/limits/. The database is below the advertised 500 MB free per-database limit. Free read/write limits apply; use the supported bulk import workflow, not one API request per row. Do not activate paid services. Example commands after installing Wrangler (Node.js required):

```sh
npx wrangler login
npx wrangler d1 create ipl-legacy
npx wrangler d1 execute ipl-legacy --remote --file=output/d1_seed.sql
```

Use the returned database binding in Sprint 2 Worker config. SQL snapshot is intended for an empty database only; remote import was not performed, and D1-specific quota/runtime behavior remains untested. A local SQLite round-trip test is included in the verification report. If D1 import quota blocks deployment, use split static assets generated locally instead of paying. Never publish the SQLite file or entire raw CSV as an unrestricted asset before licence review.

## Sprint scope
This is a data layer, not yet a frontend, HTTP API, ML system or Gemini integration. Official NRR, complete player identity reconciliation, venue normalization and full scorecard cross-verification remain open. See AUDIT.md for explicit limitations. No live data is used.
