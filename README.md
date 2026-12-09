# IPL Legacy 2.0

**Every ball. Every story.**

IPL Legacy is an independent historical cricket research and analytics project. It brings IPL seasons from **2008 to 2024** into one archive, with a React web app, a typed REST API, statistical analysis, and browser-based cricket simulations. It is not affiliated with the IPL, BCCI, or any franchise, and it does not provide live scores.

**Project site:** [ipl-legacy.ipllegacy.workers.dev](https://ipl-legacy.ipllegacy.workers.dev) · **Database and project information:** [About & data licence](https://ipl-legacy.ipllegacy.workers.dev/about)

## What you can explore

- **Historical archive:** Search matches and players; browse reconstructed scorecards, innings timelines, wickets, partnerships, and season results.
- **Teams and venues:** Explore franchise histories, head-to-head results, recorded rosters, trophy winners, and venue trends.
- **Advanced analytics:** Compare players, inspect batter–bowler matchups, search batting and bowling records, and filter scoring, phase, toss, chase, and consistency statistics.
- **Cricket Lab:** Replay archived matches, explore chase win-probability and innings-score estimates, run seeded chase simulations, compare player profiles, and inspect model evaluation.
- **Ask Cricket AI:** Ask archive questions through allowlisted, read-only statistical tools. Local tool mode works without an external provider; optional Gemini selection is disabled by default and requires explicit consent when enabled.

All results describe the historical archive. They are not live updates or guarantees about future performance.

## Archive at a glance

| Coverage | Contents |
| --- | --- |
| Seasons | 17 (2008–2024) |
| Matches | 1,095 |
| Deliveries | 260,920 |
| Innings | 2,217 |
| Player identity records | 741 |
| Franchises / venues | 15 / 58 |
| API | 34 endpoints |
| AI tools | 19 allowlisted tools |

The archive preserves source anomalies rather than filling in unrecorded events. Career and season summaries exclude super overs. Rosters are observed in the match data, not official squad lists; venue names can refer to the same physical ground under different labels. See [Limitations](#limitations) and the [data provenance](docs/DATA_PROVENANCE.md) for details.

## How it is built

- **Web:** React 19, TypeScript, React Router, Vite, and Tailwind CSS
- **API:** Hono, running locally on Node.js or at the edge on Cloudflare Workers
- **Storage:** Normalized SQLite locally; Cloudflare D1 in the Worker deployment
- **Data and models:** Python ETL and scikit-learn training; exported model inference and match simulations run in TypeScript in the browser

```text
React + TypeScript browser app
    ├── Historical views and analytics ── Hono REST API ── SQLite / Cloudflare D1
    └── Match replay, predictions, simulations, and player similarity

Python ETL ── SQLite archive ── D1 seed / API snapshots
Python model training ── JSON model artifacts ── TypeScript inference
```

The API reference lists all routes and parameters: [docs/API_REFERENCE.md](docs/API_REFERENCE.md).

## Run locally

### Requirements

- Node.js **22.13 or newer** and npm
- Python **3.10 or newer** for the data and model pipeline
- An authorized copy of the source `matches.csv` and `deliveries.csv` files to rebuild the archive

This Git repository is **source-only**. Raw CSVs, generated SQLite/D1 files, trained model JSON, generated API snapshots, and the database download are excluded. A fresh clone therefore needs the authorized source data and generated artifacts before all local app and release commands can run. Follow [data provenance](docs/DATA_PROVENANCE.md) and [data rights](docs/DATA_RIGHTS.md) before obtaining or redistributing data.

### Install and generate local artifacts

From the repository root, in PowerShell:

```powershell
npm.cmd install

# Put authorized matches.csv and deliveries.csv in data/raw/ first.
python scripts/build.py
python scripts/validate.py
python scripts/export_d1.py

# Train browser/API model artifacts.
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
.\.venv\Scripts\python.exe ml/train.py

# Generate API snapshots and prepare/verify release artifacts.
npm.cmd run snapshots
python scripts/verify_release.py
```

The data pipeline creates the local database at `output/ipl_legacy.db`. Keep source CSVs, generated data, local environment files, and credentials out of Git; the provided `.gitignore` excludes them.

### Start the app

Run the API and web app in separate PowerShell terminals:

```powershell
# Terminal 1 — API at http://localhost:8787
npm.cmd run dev
```

```powershell
# Terminal 2 — web app at http://localhost:5173
npm.cmd run web
```

The Vite app proxies `/api` requests to the local API. Optional HTTP smoke check, with both servers running:

```powershell
npm.cmd run smoke -- http://localhost:5173
```

Optional local Gemini setup is documented in [docs/GEMINI_SETUP.md](docs/GEMINI_SETUP.md). Keep provider access disabled unless you have confirmed the provider account's terms and configured the app's consent and quota controls. Never commit `.env` or `.dev.vars`.

## Models and evaluation

The Cricket Lab includes a logistic-regression chase win-probability baseline and a ridge-regression first-innings score baseline. Models use chronological, match-level splits: training seasons 2008–2019, validation seasons 2020–2021, and held-out test seasons 2022–2024. In the documented held-out evaluation, chase ROC-AUC is **0.8726** with Brier score **0.1479**; score prediction MAE is **18.07 runs**. These are historical baseline results, not promises of predictive accuracy on future seasons or individual matches.

See [docs/SPRINT6_RELEASE.md](docs/SPRINT6_RELEASE.md) for split details, calibration, parity checks, and evaluation limitations.

## Data sources and licensing

The adapted database is documented under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/), with applicable database contents rights described in the project notices. The documented source is Patrick B's [IPL Complete Dataset](https://www.kaggle.com/datasets/patrickb1912/ipl-complete-dataset-20082020), which credits [Cricsheet](https://cricsheet.org/). Consult the project’s [data licence](DATA_LICENSE.md), [provenance](docs/DATA_PROVENANCE.md), and [rights checklist](docs/DATA_RIGHTS.md) for attribution, source hashes, and operator review requirements. Hash matches establish file identity; they do not establish redistribution rights.

The project site provides a [database download](https://ipl-legacy.ipllegacy.workers.dev/downloads/ipl-legacy-database.zip) with accompanying notices. If you redistribute the database or operate a public instance, retain applicable attribution and notices and complete the rights review for your own use.

## Deployment

Cloudflare Workers and D1 deployment is intentionally gated by default. `wrangler.toml` disables public access, indexing, and external AI until an operator completes the data-rights review and prepares a private deployment manifest. The repository includes a deployment example, not real account credentials or database IDs.

Read the [deployment handbook](docs/DEPLOYMENT.md) and [production architecture](docs/PRODUCTION_ARCHITECTURE.md) before preparing a deployment. Do not treat the example configuration as authorization or proof of a completed release.

## Project documentation

| Guide | Description |
| --- | --- |
| [API reference](docs/API_REFERENCE.md) | REST endpoints, filters, response shapes, and AI tools |
| [Data rights](docs/DATA_RIGHTS.md) | Operator checklist for public access and redistribution |
| [Data provenance](docs/DATA_PROVENANCE.md) | Source notes, coverage, and SHA-256 values |
| [Deployment handbook](docs/DEPLOYMENT.md) | Local acceptance and gated Cloudflare deployment |
| [Production architecture](docs/PRODUCTION_ARCHITECTURE.md) | Worker release gate, cache, quotas, and security controls |
| [Maintenance](docs/MAINTENANCE.md) | Rebuilding the archive and models, validation, and troubleshooting |
| [Model evaluation](docs/SPRINT6_RELEASE.md) | Chronological evaluation and model limitations |
| [Gemini setup](docs/GEMINI_SETUP.md) | Optional local provider configuration |
| [Sprint 8.1 notes](docs/SPRINT81_RELEASE.md) | Licensing notices and database packaging details |

## Limitations

The source archive contains anomalies, including overs with more than six inferred legal balls; these are retained rather than corrected by guesswork. Boundary counts are inferred from batter runs, venue labels may be aliases, observed rosters are not official squads, and official Net Run Rate calculations are not provided. Prediction and simulation tools are simplified historical baselines. AI answers are limited to the project's read-only statistical tools and archive; optional Gemini use sends the question to the configured provider after consent.
