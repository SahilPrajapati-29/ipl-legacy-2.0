# IPL Legacy 2.0

**Every ball. Every story.**

An independent full-stack historical cricket intelligence platform exploring **17 IPL seasons (2008–2024)** through a normalized SQLite/D1 archive, a React and TypeScript frontend, a Hono REST API, locally trained chronological ML baseline models with browser-side inference, and grounded statistical AI tools.

**Live Cloudflare Workers Free deployment:** https://ipl-legacy.ipllegacy.workers.dev  
**Public database download:** https://ipl-legacy.ipllegacy.workers.dev/downloads/ipl-legacy-database.zip ([About & data licence](https://ipl-legacy.ipllegacy.workers.dev/about))

> [!NOTE]
> The deployed site runs on Cloudflare Workers Free + D1 Free with `INDEXING_ENABLED=false` and `AI_ENABLED=false` (local grounded AI tool mode; external Gemini disabled and no paid billing). IPL Legacy is an independent historical research project and is not affiliated with the IPL, BCCI, or any franchise. It does not provide live scores.

## Project at a glance

| Historical archive | Engineering & verification |
|---|---|
| 17 seasons (`2008–2024`) · 1,095 matches | 34 REST endpoints · 19 grounded AI tools |
| 260,920 deliveries · 2,217 innings | 120 precomputed immutable API responses |
| 741 player identity records · 15 franchises · 58 venues | 2 trained ML models · browser-side TS inference |
| Rule-aware cricket calculations (wides, no-balls, super overs) | 108 automated tests (`20` Python + `88` Node) |

## Features

- **Historical Archive:** Overview dashboard, season-by-season trends, match explorer, ball-by-ball timelines, reconstructed scorecards, fall of wickets, and observed batting partnerships.
- **Player, Team & Venue Intelligence:** Career and season splits (excluding super overs from regular career totals), conservative alias mapping, franchise legacy & trophy cabinet, head-to-head matchups, and venue chase/defend profiles.
- **Advanced Analytics:** Side-by-side player comparison, batter-vs-bowler phase matchups, filterable batting and bowling **Record Finder**, over-phase splits (`powerplay`, `middle`, `death`), scoring evolution, toss impact, chase difficulty, and batting consistency.
- **Cricket Lab:** Interactive Match Time Machine replay (with hidden-result spoiler protection), chase win-probability calculator, first-innings score predictor, seeded Monte Carlo chase simulator, Player DNA cosine similarity, and full model evaluation diagnostics.
- **Ask Cricket AI:** 19 allowlisted read-only statistical tools producing grounded database/ML evidence, direct offline tool execution, source links, and English/Hindi/Gujarati explanations. External Gemini tool selection is optional, disabled by default, and protected by explicit consent and daily quotas.
- **Production Controls:** Worker-first rights gate, 120 immutable snapshots, versioned Cloudflare Cache API, separate `AI_BUDGET` D1 daily admission/settlement ledger, per-client rate limiting, CSP & security headers, and a static ODbL database ZIP download.

## Technology stack

- **Frontend:** React 19, TypeScript 5.7, React Router 7, Vite 6, Tailwind CSS 3
- **API & Edge Runtime:** Hono 4, Node.js `>=22.13` (`node:sqlite` locally), Cloudflare Workers & D1
- **Data ETL & ML Training:** Python `3.10+` (artifacts trained with Python `3.13.5`, `scikit-learn 1.8.0`, `numpy 2.3.5`), SQLite (26 tables/views)

## Architecture

```text
Browser (React + TypeScript + Tailwind)
  |-- Client-side ML inference / match replay / Monte Carlo / Player DNA
  |-- Hono REST API (34 endpoints via shared Store abstraction)
       |-- Local dev: read-only node:sqlite (output/ipl_legacy.db)
       |-- Production: Cloudflare Worker (worker-first release gate & rate limiter)
            |-- 120 immutable snapshots + versioned per-location Cache API
            |-- Separate AI_BUDGET D1 admission & row-read settlement ledger
            |-- Read-only DB D1 query layer (apps/api/src/queries.ts, analytics.ts, legacy.ts, advanced.ts)
            |-- Static /downloads/ipl-legacy-database.zip (zero D1 reads)
            |-- Optional Gemini REST tool selector -> allowlisted statistical tools (disabled by default)
```

Key repository paths:
- `apps/api/src/`: Hono routes (`app.ts`), parameterized SQL layers (`queries.ts`, `analytics.ts`, `legacy.ts`, `advanced.ts`), grounded AI (`ai.ts`, `ai-budget.ts`), and Worker/production controls (`worker.ts`, `production.ts`, `local.ts`).
- `apps/web/src/`: React SPA (`main.tsx`), feature modules (`features/*.tsx`), and browser-side ML/simulation engine (`lab/engine.ts`).
- `database/`: SQLite schemas (`schema.sql`, `analytics.sql`) and operational quota schemas (`ai_budget.sql`, `edge_budget.sql`).
- `scripts/`: ETL pipeline (`build.py`, `validate.py`, `export_d1.py`, `cricket_rules.py`), snapshot & ZIP builders (`generate_snapshots.mjs`, `package_database.py`, `verify_release.py`), deployment & smoke checks (`deploy.mjs`, `smoke.mjs`).
- `ml/`: Offline chronological training and parity export (`train.py`, `requirements.txt`).
- `tests/`: Python unit tests (`tests/test_foundation.py`) and Node API/ML/AI/production tests (`tests/api/*.test.ts`).

## Model evaluation metrics

Models were trained and evaluated using a strict **chronological match-level split** across `1,012` eligible ordinary decisive 120-ball matches (`35` anomalous/incomplete matches excluded; feature scalers fitted on training years only; no future delivery or team/player ID features):

| Split | Seasons | Matches | Chase snapshots | Score snapshots |
|---|---|---:|---:|---:|
| Train | `2008–2019` | `703` | `79,079` | `76,407` |
| Validation | `2020–2021` | `110` | `12,330` | `11,989` |
| Held-out Test | `2022–2024` | `199` | `22,303` | `21,625` |

### Held-out test (`2022–2024`) performance

| Model | Algorithm | Primary test metrics | Baseline comparison |
|---|---|---|---|
| **Chase Win Probability** | Logistic Regression (`C=1`, `StandardScaler`) | ROC-AUC **`0.8726`**, Brier **`0.1479`**, Log loss **`0.4517`** | Constant prevalence Brier: `0.2516` |
| **First-Innings Score** | Ridge Regression (`alpha=10`, clipped ≥ current runs) | MAE **`18.07` runs**, RMSE **`23.93` runs**, $R^2$ **`0.4671`** | Projected run-rate MAE: `26.22` runs |

- **Train / Validation chase:** ROC-AUC `0.8704` / `0.8783`, Brier `0.1469` / `0.1367`, Log loss `0.4400` / `0.4241`.
- **Train / Validation score:** MAE `15.17` / `15.96` runs, RMSE `20.40` / `20.62` runs, $R^2$ `0.5143` / `0.5381`.
- **Python ↔ TypeScript parity:** `50/50` held-out test fixtures verified between scikit-learn and browser TS inference.
- **Additional Lab modules:** Seeded Monte Carlo simulator (`1–3,000` trials over training phase event distributions) and Player DNA cosine similarity (`168` batting / `190` bowling profiles with `>= 300` balls). See [Model evaluation](docs/SPRINT6_RELEASE.md) for caveats and calibration details.

## Dataset attribution & licensing

- **Source dataset:** [IPL Complete Dataset (2008–2024)](https://www.kaggle.com/datasets/patrickb1912/ipl-complete-dataset-20082020) by Patrick B (`patrickb1912` on Kaggle), built on upstream match data from [Cricsheet](https://cricsheet.org/).
- **Adapted database licence:** Available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/), with applicable database contents rights under [DbCL 1.0](https://opendatacommons.org/licenses/dbcl/1-0/). Cricsheet non-XML match data is under [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/) ([Cricsheet licensing](https://cricsheet.org/licensing/); CC BY 4.0 noted if XML was used upstream).
- **Attribution & provenance files:** See [DATA_LICENSE.md](DATA_LICENSE.md), [DATA_PROVENANCE.md](docs/DATA_PROVENANCE.md), and [DATA_RIGHTS.md](docs/DATA_RIGHTS.md).
- **Database download:** The unchanged SQLite archive (`ipl_legacy.db`, `34,590,720` bytes) plus `DATA_LICENSE.md` and `DATA_PROVENANCE.md` are bundled at `/downloads/ipl-legacy-database.zip` (`12,841,678` bytes) with no login, fee, or D1 query cost.

| Artifact | Verified SHA-256 |
|---|---|
| `data/raw/matches.csv` | `8a0394246d2a76b44526565f2245d8f4feff91babe57ab16676a2c3d67aa0846` |
| `data/raw/deliveries.csv` | `142236ea52950795dab266d4aa392c7645bd1a0db4704f0b8058afd96e24e2c2` |
| `output/ipl_legacy.db` | `073a7f72f74415d89bf9b1e8e357eeccb710095defefda3333e38cfc897f0d2c` |

## Reproducibility (source-only clone)

This GitHub repository tracks **source code, schemas, tests, and documentation only**. Raw CSVs, SQLite databases, D1 seeds, generated API snapshots, trained ML JSON artifacts, `deployment.local.json`, `wrangler.release.toml`, `node_modules/`, and `apps/web/dist/` are excluded via `.gitignore`.

### Prerequisites

- **Node.js `>=22.13`** and `npm` (PowerShell users: use `npm.cmd`)
- **Python `3.10+`** (with `venv` / `pip` for regenerating ML artifacts)
- Authorized copy of `matches.csv` and `deliveries.csv` placed in `data/raw/` (verify SHA-256 hashes against [DATA_PROVENANCE.md](docs/DATA_PROVENANCE.md))

### Step 1 — Install dependencies

```powershell
npm.cmd install
```

### Step 2 — Rebuild database, D1 seed, ML models, snapshots, and download ZIP

```powershell
# 1. Build, validate, and export SQLite + D1 seed from data/raw/*.csv
python scripts/build.py
python scripts/validate.py
python scripts/export_d1.py

# 2. Train ML models and export apps/web/src/lab-data/*.json
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
.\.venv\Scripts\python.exe ml/train.py

# 3. Generate 120 immutable API snapshots, verify artifact hashes, and build database ZIP
npm.cmd run snapshots
python scripts/verify_release.py
python scripts/package_database.py
```

### Step 3 — Verify tests and production build

```powershell
python -m unittest discover -s tests -v
npm.cmd test
npm.cmd run build
npm.cmd run release:check
```

Expected results: `20/20` Python tests, `88/88` Node tests (`108/108` total), `0` TypeScript errors, successful Vite build, and `release:check` passing (`11` artifact hashes and `120` snapshots).

### Step 4 — Run locally

Start the API and frontend in two terminals:

```powershell
# Terminal 1 (API at http://localhost:8787/api/v1/health)
npm.cmd run dev

# Terminal 2 (Frontend at http://localhost:5173/)
npm.cmd run web
```

Optional local HTTP smoke checks (with both servers running):

```powershell
npm.cmd run smoke -- http://localhost:5173
```

Optional free Gemini locally: copy `.env.example` to `.env`, set `AI_ENABLED=true`, `AI_FREE_TIER_CONFIRMED=true`, and your own `GEMINI_API_KEY`. See [Gemini setup](docs/GEMINI_SETUP.md). Never commit `.env`.

## Cloudflare deployment (strictly free tier)

Public deployment is gated by default in `wrangler.toml`. Before deploying your own instance:
1. Complete the [Phase B data rights checklist](docs/DATA_RIGHTS.md).
2. Copy `deployment.example.json` to `deployment.local.json` (gitignored), create two Cloudflare D1 databases (`ipl-legacy` and `ipl-legacy-budget`), and fill in your D1 IDs, `workers.dev` origin, and confirmations.
3. Follow [Deployment handbook](docs/DEPLOYMENT.md) to run `node scripts/deploy.mjs configure`, `import`, `verify`, `dry-run`, `npm.cmd run deploy`, and `npm.cmd run smoke -- <origin> --production`.

## Documentation

| Document | Contents |
|---|---|
| [Deployment handbook](docs/DEPLOYMENT.md) | Wrangler setup, D1 import, release gate, free quotas, secrets, and smoke tests |
| [Production architecture](docs/PRODUCTION_ARCHITECTURE.md) | Security headers, CSP, edge cache, D1 admission budget, and trade-offs |
| [API reference](docs/API_REFERENCE.md) | All 34 REST endpoints and 19 AI tools |
| [Maintenance](docs/MAINTENANCE.md) | Rebuilding artifacts, ML training, quota monitoring, and troubleshooting |
| [Data rights](docs/DATA_RIGHTS.md) & [Provenance](docs/DATA_PROVENANCE.md) | Operator rights checklist and source SHA-256 verification |
| [Model evaluation](docs/SPRINT6_RELEASE.md) | Chronological splits, metrics, calibration, and limitations |
| [Gemini setup](docs/GEMINI_SETUP.md) | Optional free-tier Gemini configuration |
| [Sprint 8.1 release notes](docs/SPRINT81_RELEASE.md) | Licensing compliance patch details |

## Limitations

Source data anomalies (including 29 overs with >6 inferred legal balls) are preserved rather than fabricated. Regular career/season stats exclude super overs. Observed rosters are not official squads, venue labels may alias the same physical stadium, fours/sixes are inferred from batter runs, and official Net Run Rate (NRR) is omitted. ML outputs are historical baseline estimates, not guarantees.
