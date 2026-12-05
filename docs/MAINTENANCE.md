# Maintenance and troubleshooting

## Routine local development

- Preserve the previous Sprint 8 folder. Use Node 22.13+; PowerShell users use `npm.cmd` to avoid blocked npm.ps1. Use the prior verified lockfile (dependency ranges unchanged). Stop previous servers before starting ports 8787/5173. No execution policy changes required.
- Verify `npm.cmd test`, `python -m unittest discover -s tests -v`, `npm.cmd run build`, `npm.cmd run release:check`. Do not commit local secrets or `.wrangler` state.
- To reproduce the Sprint 5 performance measurements: `node --experimental-strip-types scripts/benchmark_advanced.mjs`. Local wall-clock latency is not D1 rows read.
- For private dataset rebuilds, back up the database and previous artifacts first. Use an authorized source with the exact original CSV headers. Run the following in the project root:

```powershell
python scripts/build.py
python scripts/validate.py
python scripts/export_d1.py
npm.cmd run snapshots
python scripts/verify_release.py
```

This release's validation expects the original 2008–2024 archive, 1,095 matches and 260,920 deliveries. New seasons or changed CSVs require an explicit schema/identity review, validation/count updates and re-evaluation; do not relabel older models as current. The ID assignment is not yet a stable incremental identity registry. Do not blindly overwrite a remote DB. Create and verify a fresh authorized database before changing a release binding; review the free plan's DB count and delete unused databases only after backup and deliberate approval.

## Reproducible ML development (optional)

Python 3.13 was used for the bundled trained artifacts. The runtime needs no Python ML server. The pinned scientific libraries may not be available for every Python version. Train in a separate virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
.\.venv\Scripts\python.exe ml/train.py
npm.cmd run snapshots
python scripts/verify_release.py
npm.cmd run test:queries
npm.cmd run build
```

Training splits by match and chronological season (2008–19 train, 2020–21 validation, 2022–24 held out). Keep unsupported matches excluded as documented; do not fit scalers or tune on held-out test outcomes. The 50 parity fixtures compare Python and TypeScript. When replacing the archive, validate model provenance, metrics, exported files and browser predictions together. `verify_release.py` writes the new artifact manifest after validation.

## Troubleshooting

| Symptom | Action |
|---|---|
| PowerShell blocks npm.ps1 | Use `npm.cmd`, not a policy bypass |
| npm install fails | Confirm Node 22+, use previous lockfile and network access; no paid package service required |
| EADDRINUSE / Vite proxy errors | Stop previous-sprint processes and restart API on 8787 / Vite on 5173 |
| Missing DB/models/snapshots | Private ZIP contains all; source-only clone requires authorized CSV and generated artifacts (build/validate/export/train/snapshot) |
| Release check hash mismatch | Confirm data provenance; rebuild generated snapshots and run `python scripts/verify_release.py`; never bypass the hash check |
| 429 | Edge rate or daily dynamic budget; wait per Retry-After, use cached/default views; avoid repeated retry loops |
| 503 | Rights gate, missing D1 binding, provider quota or database error; check Cloudflare dashboard and configuration |
| Remote D1 import fails | Verify fresh DB, seed file and official import limits. Do not switch to paid plan or retry partial data blindly |
| Static route returns HTML instead of JSON | Check Worker-first `/api/` routing and correct build/assets binding |
| Blank frontend | Inspect browser console, CSP, build assets and API response. Run `npm.cmd run smoke`; never disable CSP broadly just to hide an error |
| AI local fallback | Check API status, free-model eligibility, quota, consent and secret configuration; no paid fallback |
| API key accidentally exposed | Revoke/rotate at Google AI Studio; remove from repository history and deployment logs; use Wrangler secret storage |

## Production operations

Monitor Workers request counts, CPU errors, D1 read/write metrics and Gemini usage (official dashboards, no paid monitoring tools). The edge quota ledger tracks one UTC-day row for total dynamic requests/admission units; the separate provider budget tracks Pacific-day requests. Inspect `edge_daily_budget` and `ai_daily_budget` via authorized D1 console, not a public API. Avoid logging or copying user questions. Use a new data/code-versioned cache namespace on deployment, which the script derives from preserved hashes. Shared Cache API entries are per-location. Respect privacy and the dataset-rights gate; see deployment handbook for pause/rollback.

After any authorized data or licence notice update, regenerate the data-only ZIP with `python scripts/package_database.py` and rebuild. Keep provenance accurate and re-review rights before publication.
