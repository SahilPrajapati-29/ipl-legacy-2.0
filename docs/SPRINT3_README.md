# IPL Legacy 2.0 — Sprint 3

Historical IPL analytics, 2008–2024. React + TypeScript + Vite + Tailwind, Hono REST API, local SQLite and optional Cloudflare D1/Workers. No live cricket API, no paid service, no AI key required. All data is from Sprint 1, unchanged.

## Run locally (Windows / macOS / Linux)

1. Extract the ZIP and open the `ipl-legacy-sprint3` folder in VS Code. All commands below run from this folder (where package.json lives).
2. Install Node.js 22.13+ (22 LTS recommended), including npm. Python 3.10+ is only needed for rebuilding the database and legacy tests.
3. Run `npm install` (requires internet). The database is already populated at `output/ipl_legacy.db`; no MySQL or account needed.
4. Terminal 1: `npm run dev` (starts the local API at http://localhost:8787).
5. Terminal 2: `npm run web` (starts Vite; open http://localhost:5173).
6. Keep both terminals running. Ctrl+C stops each process.

Check http://localhost:8787/api/v1/health if the frontend cannot load data. If port 5173 is busy, Vite prints the alternate port. API port is fixed to 8787. `node:sqlite` may produce an experimental warning on Node 22; this is expected. Do not use Node 20.

## Features implemented in source

- Dashboard with real totals, season chart, batting and bowling leaders and newest archived matches.
- Player directory with alias search and pagination; batting/bowling career and season tables.
- Match directory with year, team, venue/name and match-ID filters; batting/bowling scorecards, toss and award, innings and super overs.
- Global debounced search for players, teams and matches; team results lead to filtered matches.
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

## Verify

Run `npm run test:queries` (15 dependency-free tests) and `python -m unittest discover -s tests -v` (20 tests). After npm install run `npm test` (21 expected tests, including six HTTP tests) and `npm run build`. Open match 335982, check 222/82 totals, timeline filters, partnership totals, chart value tables and player recent form. Try a match with super overs and mobile viewport.

This environment passed 15/15 query tests (including reconciliation of all 2,217 innings) and 20/20 Python tests. All 13 TS/TSX files passed transpile syntax checks, not full type checking. npm dependencies were unavailable offline and online install timed out; HTTP tests, production build and browser verification remain pending. The supplied Sprint 2 ZIP lacks the lockfile generated on your Windows machine. Retain your locally verified lockfile when possible (update package name to match package.json if needed), or install and generate one. No cloud deployment performed.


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

Missing resources: 404. Invalid parameters: 400. Unexpected errors: generic 500. Search supports literal wildcard escaping. Match search matches team/venue names or exact match ID, not arbitrary natural language. Queries use precomputed aggregates except counts and small directory lookups. HTTP Cache-Control is supplied, but no shared edge cache or bot rate limiting is implemented yet.

## Optional free cloud deployment (not performed)

Do NOT publish source data until the original dataset's redistribution rights are confirmed. Use only the Workers Free plan and D1 free allocation, no paid add-ons or billing upgrades. Verify current limits with official Cloudflare documentation before proceeding. This project uses a single Worker with static assets and same-origin API instead of a separate Pages project to simplify routing.

1. `npm install` then `npm run build` and `npm test` locally. Stop if any fail.
2. Create a free Cloudflare account, run `npx wrangler login`, then `npx wrangler d1 create ipl-legacy`.
3. Replace `REPLACE_WITH_FREE_D1_DATABASE_ID` in root `wrangler.toml` with the new database ID. Keep binding `DB`.
4. Import into an empty database: `npx wrangler d1 execute ipl-legacy --remote --file=output/d1_seed.sql`. The Sprint 1 seed was locally validated but remote statement/size/quota compatibility is untested; if import is rejected, inspect the error and split/rework the import without enabling paid services. Do not retry blindly into a partially populated database.
5. Verify `npx wrangler d1 execute ipl-legacy --remote --command="SELECT COUNT(*) FROM matches"` returns 1095 and deliveries returns 260920.
6. `npm run deploy`. Use the free workers.dev URL printed by Wrangler. Check homepage, deep links and API endpoints. No custom domain required.

Docs: https://developers.cloudflare.com/workers/ and https://developers.cloudflare.com/d1/ . Cloudflare configuration is a template, not a verified deployment. Free-tier quotas may cause requests to fail; unlimited usage and uptime are not guaranteed. Before public release, add abuse protection and measure D1 row reads, particularly alias search and dashboard counts. Do not enable automatic paid upgrades.

## Data limitations inherited from Sprint 1

See `docs/AUDIT.md`, `docs/SPRINT1_README.md`, and `output/validation.json`. Dataset provenance/licence remains unresolved; 29 inferred over-length anomalies, D/L specialized statistics, official NRR, full player/venue reconciliation and boundary metadata remain outstanding. Counts and leaderboards are dataset-derived, not independently reconciled with every official scorecard. No new data was fabricated. No current/live score features. Gemini, ML, Cricket Lab and dedicated team/season analytics pages are future sprints, not implemented here.

## Structure

- `apps/web`: Vite React app, CSS/Tailwind design tokens and pages.
- `apps/api`: Hono routes, shared query service and SQLite / D1 adapters.
- `database`, `scripts`, `data`, `output`, `tests`: Sprint 1 pipeline and DB preserved.
- `tests/api`: Sprint 3 tests.
- `wrangler.toml`: optional single Worker deployment template.
