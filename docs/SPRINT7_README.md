# IPL Legacy 2.0 — Sprint 6

Historical IPL analytics, 2008–2024. React + TypeScript + Vite + Tailwind, Hono REST API, local SQLite and optional Cloudflare D1/Workers. No live cricket API, no paid service, no AI key required. All data is from Sprint 1, unchanged.

## Run locally (Windows / macOS / Linux)

1. Extract the ZIP and open the `ipl-legacy-sprint6` folder in VS Code. All commands below run from this folder (where package.json lives).
2. Install Node.js 22.13+ (22 LTS recommended), including npm. Python 3.10+ is only needed for rebuilding the database and legacy tests.
3. Run `npm.cmd install` (requires internet). The database is already populated at `output/ipl_legacy.db`; no MySQL or account needed.
4. Terminal 1: `npm.cmd run dev` (starts the local API at http://localhost:8787).
5. Terminal 2: `npm.cmd run web` (starts Vite; open http://localhost:5173).
6. Keep both terminals running. Ctrl+C stops each process.

Check http://localhost:8787/api/v1/health if the frontend cannot load data. If port 5173 is busy, Vite prints the alternate port. API port is fixed to 8787. `node:sqlite` may produce an experimental warning on Node 22; this is expected. Do not use Node 20.

## Features implemented in source

- Dashboard with real totals, season chart, batting and bowling leaders and newest archived matches.
- Player directory with alias search and pagination; batting/bowling career and season tables.
- Match directory with year, team, venue/name and match-ID filters; batting/bowling scorecards, toss and award, innings and super overs.
- Global debounced search for players, teams and matches; team results lead to franchise profiles.
- Responsive navigation, light/dark themes, empty/loading/error states, accessible controls.
- Parameterized SQL, read-only local SQLite, validated numeric parameters, bounded pagination, JSON errors.
- Shared query functions across local Node SQLite and cloud D1; no Python server needed.

## Sprint 3 additions

- Match timeline with event filters and pagination, all recorded innings including super overs.
- Fall of wickets and observed batting-pair segments, including extras and pair changes. Not official partnership records.
- Cumulative score and run-rate charts for regular innings, using actual legal-ball counts, with accessible value tables.
- Dismissal kind displayed in batting scorecards; historical last-ten batting and bowling innings, season trend charts.
- Shared API hook prevents stale responses; global search waits for the current debounced query.
- New endpoints: GET /api/v1/matches/:id/timeline and GET /api/v1/players/:id/form. Original routes and schema remain compatible.

## Sprint 4 additions

Eight new routes: `/teams`, `/teams/:id`, `/teams/head-to-head`, `/seasons`, `/seasons/:year`, `/venues`, `/venues/:id`, `/trophy-cabinet`. Team and venue player leaders exclude super overs; team results include all stages. Rosters are observed participants, not registered squads. League standings are sorted by points then name, without official NRR or rank. Season leaders use regular innings across all stages. Trophies come from final-match winners. Venue chase rates use second innings and decisive runs/wickets results with no special method. Existing database and dependency ranges are unchanged.

## Sprint 5 additions

Visit `/analytics` to access player comparison, batter/bowler matchups, batting and bowling Record Finder, phase analysis, scoring trends, toss analysis, chase difficulty and batting consistency. Filters are URL-based and applied explicitly to avoid requests on every filter change. Player profile links preselect the player. The data and old endpoints are unchanged. Common season-only rankings use indexed season aggregates; detailed filters and dot-ball rankings use regular delivery records. Dot percentages are null on the fast path. See `docs/SPRINT5_RELEASE.md` for definitions, limitations and API examples.

## Sprint 6 additions — Cricket Lab and machine learning

Visit `/lab`. The eight new routes are `/lab`, `/lab/replay`, `/lab/replay/:matchId`, `/lab/chase`, `/lab/score-predictor`, `/lab/simulator`, `/lab/player-dna`, and `/lab/models`. The lab is loaded lazily; it reuses existing match and timeline endpoints. All 31 APIs, SQLite/D1 adapters, schema and raw database remain unchanged. No runtime Python, paid services, new npm dependency or API key is needed. The optional Dream XI builder is deferred.

The match replay provides recorded-event playback (including extras and super overs), a position slider, adjustable speed, over and innings jumps, prefix batting/bowling cards and hidden-result mode (UI-only, not a restriction on downloaded data). The chase and score calculators, seeded Monte Carlo simulator, and career-profile similarity all execute in the browser. The lab includes model evaluation and calibration tables. See `docs/SPRINT6_RELEASE.md`.

Sprint 5 UI fixes: seasons and IDs render without thousands separators, CV displays up to three decimals, and the small-screen navigation has a collapsible menu.

### Optional: reproduce model training locally

Pretrained JSON artifacts are already shipped under `apps/web/src/lab-data/`. **Do not install Python ML dependencies to merely run the website.** To retrain with a compatible Python version (the release was trained with Python 3.13.5):

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
.\.venv\Scripts\python.exe ml/train.py
npm.cmd run test:queries
npm.cmd run build
```

Training dependencies are open-source and free; downloading packages requires internet. If the pinned wheels are unavailable on your Python version, use Python 3.13. Training reads the existing database in read-only mode, exports browser JSON and writes reports under `output/`. It does not change the database. Do not publish raw or derived data until dataset redistribution rights are verified. Model estimates are illustrative analytical outputs, not guaranteed outcomes.

## Verify (Windows PowerShell)

Use `npm.cmd` rather than `npm` if PowerShell blocks npm.ps1. On other platforms use npm. Copy the locally verified Sprint 5 package-lock.json if available, update both root name entries to `ipl-legacy-sprint6`, and run `npm.cmd install`. The supplied archive does not include your locally generated lockfile.

```powershell
python -m unittest discover -s tests -v
npm.cmd run test:queries
npm.cmd test
npm.cmd run build
```

Acceptance targets: 20 Python tests, 45 Node query/engine tests (included in full Node suite), 53 total Node tests (8 HTTP), 73 combined tests, successful TypeScript and Vite build. This environment passed 20 Python and 45 query/engine tests; all 22 TS/TSX files passed transpile syntax checks. The pure lab engine and shared advanced/query modules passed standalone strict TypeScript checking. npm offline cache was missing dependencies and online installation timed out; eight HTTP tests, full application type checking, Vite build and browser walkthrough remain unexecuted here. No new npm dependencies. See `docs/SPRINT6_RELEASE.md` for the browser acceptance checklist.

### Reuse the signed-off Sprint 5 lockfile (optional)

If the extracted folders are siblings, from Sprint 6:

```powershell
Copy-Item ..\ipl-legacy-sprint5\package-lock.json .\package-lock.json
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package-lock.json','utf8'));p.name='ipl-legacy-sprint6';p.packages[''].name=p.name;fs.writeFileSync('package-lock.json',JSON.stringify(p,null,2)+'\n')"
npm.cmd install
```

Otherwise substitute the actual Sprint 5 lockfile path. Stop earlier servers before starting Sprint 6. Run `node --experimental-strip-types scripts/benchmark_advanced.mjs` to repeat the local performance benchmark.

## API

All endpoints GET, JSON, under `/api/v1`.

| Path | Parameters / purpose |
|---|---|
| `/health` | Service health |
| `/dashboard` | Counts, seasons, leaders, six latest archive matches |
| `/players` | q, limit (1–50), offset (0–10000) |
| `/players/:id` | Career and season statistics |
| `/matches` | q, season (2008–2024), team (numeric ID), limit, offset |
| `/matches/:id` | Match metadata and all available innings scorecards |
| `/search` | q (2–80 chars); player, team, match results |
| `/teams` | Franchise IDs and names |
| `/teams/:id` | Franchise profile, aliases, season stats, title finals, player leaders |
| `/teams/:id/seasons` | All-stage season results |
| `/teams/:id/players` | Required season parameter, observed participants |
| `/teams/head-to-head` | Required a and b team IDs; all recorded meetings |
| `/seasons` | Year and match counts |
| `/seasons/:year` | Season overview, standings, leaders and playoffs |
| `/seasons/:year/standings` | League points table, no official NRR |
| `/seasons/:year/leaderboards` | Top 20 batters and bowlers |
| `/seasons/:year/playoffs` | Non-league matches |
| `/venues` | Venue directory with historical aggregate metrics |
| `/venues/:id` | Venue results, trends, eligible chase results, player leaders, recent 20 matches |
| `/trophies` | Recorded final matches |
| `/matches/:id/timeline` | Delivery timeline, wickets and partnerships |
| `/players/:id/form` | Recent archived innings |

Missing resources: 404. Invalid parameters: 400. Unexpected errors: generic 500. Search supports literal wildcard escaping. Match search matches team/venue names or exact match ID, not arbitrary natural language. Queries use precomputed aggregates except counts and small directory lookups. HTTP Cache-Control is supplied, but no shared edge cache or bot rate limiting is implemented yet.

## Optional free cloud deployment (not performed)

Do NOT publish source data until the original dataset's redistribution rights are confirmed. Use only the Workers Free plan and D1 free allocation, no paid add-ons or billing upgrades. Verify current limits with official Cloudflare documentation before proceeding. This project uses a single Worker with static assets and same-origin API instead of a separate Pages project to simplify routing.

1. `npm.cmd install` then `npm.cmd run build` and `npm.cmd test` locally. Stop if any fail.
2. Create a free Cloudflare account, run `npx.cmd wrangler login`, then `npx.cmd wrangler d1 create ipl-legacy`.
3. Replace `REPLACE_WITH_FREE_D1_DATABASE_ID` in root `wrangler.toml` with the new database ID. Keep binding `DB`.
4. Import into an empty database: `npx.cmd wrangler d1 execute ipl-legacy --remote --file=output/d1_seed.sql`. The Sprint 1 seed was locally validated but remote statement/size/quota compatibility is untested; if import is rejected, inspect the error and split/rework the import without enabling paid services. Do not retry blindly into a partially populated database.
5. Verify `npx.cmd wrangler d1 execute ipl-legacy --remote --command="SELECT COUNT(*) FROM matches"` returns 1095 and deliveries returns 260920.
6. `npm.cmd run deploy`. Use the free workers.dev URL printed by Wrangler. Check homepage, deep links and API endpoints. No custom domain required.

Docs: https://developers.cloudflare.com/workers/ and https://developers.cloudflare.com/d1/ . Cloudflare configuration is a template, not a verified deployment. Free-tier quotas may cause requests to fail; unlimited usage and uptime are not guaranteed. Before public release, add abuse protection and measure D1 row reads, particularly alias search and dashboard counts. Do not enable automatic paid upgrades.

## Data limitations inherited from Sprint 1

See `docs/AUDIT.md`, `docs/SPRINT1_README.md`, and `output/validation.json`. Dataset provenance/licence remains unresolved; 29 inferred over-length anomalies, D/L specialized statistics, official NRR, full player/venue reconciliation and boundary metadata remain outstanding. Counts and leaderboards are dataset-derived, not independently reconciled with every official scorecard. No new data was fabricated. No current/live score features. Gemini integration remains a future sprint; Cricket Lab and offline-trained ML are now included. Franchise and venue leader queries use scorecard joins; measure D1 row reads and CPU use before public launch.

## Structure

- `apps/web`: Vite React app, CSS/Tailwind design tokens and pages.
- `apps/api`: Hono routes, shared query service and SQLite / D1 adapters.
- `database`, `scripts`, `data`, `output`, `tests`: Sprint 1 pipeline and DB preserved.
- `tests/api`: cumulative Node query, HTTP and lab-engine tests.
- `wrangler.toml`: optional single Worker deployment template.


### Sprint 5 API additions

All GET, under `/api/v1`. Existing endpoints remain unchanged.

| Path | Additional parameters |
|---|---|
| `/analytics/compare` | a, b (player IDs), min_balls |
| `/analytics/matchups` | batter, bowler (player IDs), min_balls |
| `/records/batting` | metric, min_balls, limit, offset |
| `/records/bowling` | metric, min_balls, limit, offset |
| `/analytics/scoring-trends` | delivery filters |
| `/analytics/phases` | delivery filters |
| `/analytics/toss` | match-level filters |
| `/analytics/chases` | match-level filters |
| `/analytics/consistency` | player ID |

Common filters: `from` and `to` (2008–2024), `venue` (ID), `opposition` (ID), `phase` (all/powerplay/middle/death), `innings` (1/2 or omitted). For toss/chases, opposition means either participating franchise, and phase/innings are not supported. See release notes for complete semantics and limitations.

---
# Sprint 7 — AI workspace (current release)

Preserve Sprint 6 as a backup. From the new project directory copy your verified Sprint 6 `package-lock.json` if available, update both root package name fields to `ipl-legacy-sprint7`, then run:

```powershell
npm.cmd install
python -m unittest discover -s tests -v
npm.cmd test
npm.cmd run build
```

Expected tests: 20 Python + 67 Node (58 query/engine/AI + 9 HTTP) = 87 total. The supplied ZIP does not contain your Windows-generated lockfile. No dependency version ranges changed. Run `npm.cmd run dev` and `npm.cmd run web` in separate terminals after stopping older servers. Open http://localhost:5173/ai. No API key required for local commands or direct tools. Optional live Gemini setup: [docs/GEMINI_SETUP.md](docs/GEMINI_SETUP.md). Details and limitations: [docs/SPRINT7_RELEASE.md](docs/SPRINT7_RELEASE.md). Historical sections above document earlier sprints; the Sprint 7 counts and commands supersede older acceptance targets. Use `npm.cmd` in PowerShell to avoid execution policy blocks.

New routes: `/ai`, `/ai/examples`, `/ai/methodology`; GET `/api/v1/ai/status`, GET `/api/v1/ai/capabilities`, POST `/api/v1/ai/ask`.

Example local API body: `{"question":"Compare Virat Kohli and Suresh Raina","language":"en"}`. Direct tool body: `{"question":"Explain prediction","language":"gu","tool":{"name":"explain_chase","args":{"runs":145,"balls":90,"wickets":4,"target":190}}}`.
