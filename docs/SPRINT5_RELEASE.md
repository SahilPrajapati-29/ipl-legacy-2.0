# Sprint 5 — Advanced Cricket Analytics

## Release scope and compatibility

Built from the supplied Sprint 4 ZIP; the user's Windows acceptance report is the baseline. The locally generated package-lock.json was not included in that ZIP. No dependency or devDependency ranges changed. All 22 existing endpoints and 51 existing tests were retained. No migrations, remote account, paid API, Gemini key or external cricket data provider are required. The original database, schema, analytics SQL and D1 seed are unchanged. The new backend uses the same read-only Store.all(sql,args) adapter for Node SQLite and D1.

## Features and routes

- `/analytics`: analytics landing page.
- `/analytics/compare`: compare batting and bowling for two players under the same filters; career/filtered totals, rates, highest matching innings/segment, inferred boundary frequency, phase splits, sample warnings and strike-rate charts.
- `/analytics/matchups`: credited bowler dismissals of the selected batter, runs, balls faced, fours/sixes, scoreless batting balls, season and phase splits, dismissal kinds, up to 50 recent matching games and low-sample warning.
- `/analytics/records`: batting/bowling rankings with range, venue, opposition, phase, innings, ranking metric, minimum balls and bounded pagination. Undefined ranking metrics are excluded; stable player-ID tie break. Common rankings use indexed season aggregates; dot metrics and detailed filters use delivery records.
- `/analytics/phases`: historical phase totals and run-rate chart, links to phase-specialist Record Finder queries.
- `/analytics/trends`: matching innings/segment mean runs, strike rate, bowling economy, fours/sixes, sixes per match, counts and charts.
- `/analytics/toss`: outcome of toss-winning side by decision and season, with denominator and small-sample indicator.
- `/analytics/chases`: success percentages by target bucket for standard 120-ball chases, with denominator and small-sample indicator.
- `/analytics/consistency`: observed striker innings/segment runs, mean, population standard deviation, coefficient of variation and up to 50 recent matching records; no arbitrary quality score.

Filters are applied with a form and persisted in the URL. Player selectors search the existing paginated directory (up to 50 matching names); player profile links provide preselected IDs. Empty/loading/error states and chart value tables are included. No additional chart dependency was introduced. Mobile and dark/light styles extend the existing design.

## API contract

All routes GET under `/api/v1`, using JSON and the existing error convention (400 invalid input; 404 missing required player). IDs must be positive safe integers up to 1,000,000. Unrecognized numeric venue/opposition IDs yield empty data. Defaults: 2008–2024, all phases, all venues/opponents, both regular innings. Omit unused numeric filters (do not send zero). Season bounds are inclusive; from must not exceed to. Phase values all/powerplay/middle/death. Innings 1 or 2. Opposition is the bowling franchise for batting statistics and batting franchise for bowling statistics. For toss/chases it is either participating franchise; phase/innings filters are rejected. For overall scoring/phase trends the opposition filter refers to the bowling franchise. Unknown extra parameters are ignored (including the UI's kind selector). All SQL values are bound; SQL metric and sort direction are selected from closed allowlists.

| Route | Example query | Result |
|---|---|---|
| /analytics/compare | a=713&b=659 | filters, min_balls, players (profile, batting, bowling), phase splits |
| /analytics/matchups | batter=713&bowler=1 | filters, batter, bowler, total, bySeason, byPhase, encounters, dismissals, min_balls |
| /records/batting | from=2018&to=2024&phase=death&metric=strike_rate&min_balls=200 | filters, metric, min_balls, source, items, limit, offset, hasMore |
| /records/bowling | metric=economy&min_balls=200 | same pagination contract |
| /analytics/scoring-trends | from=2015&to=2024 | season rows |
| /analytics/phases | venue=1 | season/phase rows |
| /analytics/toss | from=2024&to=2024 | season/decision rows |
| /analytics/chases | from=2018&to=2024 | target bucket rows |
| /analytics/consistency | player=713 | profile, filters, innings, mean, sd, cv, lowSample, rows |

Records: batting metrics runs, strike_rate, average, sixes, fours, dot_pct; bowling wickets, economy, average, strike_rate, dot_pct. Lower bowling economy/average/strike rate and lower batting dot_pct rank first; others descending. Default 100 minimum balls, 25 rows, maximum 50, offset maximum 1000. Matchup default 30 balls, compare 100; thresholds are warnings in comparisons, hard filters in rankings. Lower requested thresholds are permitted for exploration. Balls alone do not guarantee stable averages when dismissals/wickets are rare. Null rates are distinct from zero. Both comparison players must differ; both matchup players must differ.

## Statistical definitions and known limitations

- All delivery analytics use `regular_deliveries`; super overs remain visible in original match pages but excluded from career statistics.
- Batting balls use `ball_faced`, bowling balls use `legal_ball`; batting dismissals use actual dismissed player and team_wicket; matchups count only credited bowler wickets of the selected batter. Bowling economy = 6 * bowler runs / legal balls. Zero denominators return null.
- Batting dot percentage = ball-faced events with zero batter runs / balls faced; bowling dot percentage = legal balls with zero bowler runs / legal balls. They are not the same as team scoreless delivery rate.
- Boundary percentage is the frequency of four/six batter-run events per ball faced, inferred from runs rather than a physical boundary flag. Existing source caveats remain. Highest filtered score is highest matching innings segment when phase filters are active, not necessarily full innings score.
- Fixed phases are recorded overs 1–6, 7–15, 16–20. Shortened matches are not reclassified by actual fielding restrictions. The 29 anomalous overs are retained.
- Consistency is calculated on innings/segments where the player appears as striker; a non-striker-only appearance is not included. Standard deviation divides by N; CV=SD/mean, null if mean is zero or absent. Fewer than 10 records triggers warning. This is descriptive batting consistency, not a bowling consistency model or quality rating.
- Toss denominator: matches with recorded winner, toss winner and valid bat/field decision. Includes recorded decisive outcomes from special methods and resolved ties where applicable. Toss relationship does not imply causality.
- Chase denominator: second innings exists, 120-ball target, positive target, no special method, runs/wickets result and winner. Target buckets below 120, 120–149, 150–179, 180–199, 200+. Historical results are not calibrated predictions. Toss/chase groups under 20 are marked small.
- The dataset ends in 2024. No live scores. No official NRR or independently verified standings tie-breaks. No official squad or venue identity reconciliation. Dataset public redistribution licence remains unresolved.

## Optimization and free-tier readiness

`output/sprint5_query_performance.txt` records EXPLAIN QUERY PLAN and medians from five warm local executions per scenario; repeat with `node --experimental-strip-types scripts/benchmark_advanced.mjs`. The default batting records query reads 2,645 season aggregate rows rather than aggregating 260,920 raw delivery rows (bowling season table: 1,948 rows). Indexes on season, innings, batter/bowler and dismissed player are reused. Raw batting queries have a separate dismissal aggregation to capture non-striker run-outs correctly. The fast path deliberately returns null for dots/dot_pct because the existing season tables do not contain them. Select dot_pct as ranking metric or a granular filter for raw calculations. Common and raw paths were tested for equivalent overlapping totals. Existing HTTP cache headers remain. Explicit Apply filters limits repeated queries; no full archive is transferred to the browser.

Local time is not D1 latency or row billing. Raw all-season queries may read hundreds of thousands of rows and can exhaust free D1 daily quotas under public traffic. Before public deployment, measure D1 rows_read, add shared response caching/precomputed static trend summaries, quota guardrails and abuse controls. No D1 remote import, execution, quota or uptime guarantee is claimed. Do not enable paid billing to cover overages.

## Verification status

Executed in this environment: 20 Python tests passed; 35 Node SQLite query tests passed (24 existing and 11 new); 19 TS/TSX files had zero transpile syntax diagnostics; standalone strict typecheck of advanced.ts and queries.ts passed. Database and D1 seed hashes match Sprint 4. All prior tests remain in the package, and one new HTTP test covers all nine new endpoints and invalid inputs. Total expected suite: 20 Python + 43 Node (35 query + 8 HTTP) = 63. This environment lacked cached npm dependencies and online installation timed out, so 8 HTTP tests, full frontend typecheck, Vite build and browser walkthrough are pending Windows execution. The user's previous Sprint 4 results are not evidence that Sprint 5 UI has been run.

## Windows acceptance walkthrough

1. Extract to its own folder; keep Sprint 4 intact. Optionally copy its verified package-lock.json, rename root name fields, then `npm.cmd install`.
2. `python -m unittest discover -s tests -v` (20), `npm.cmd test` (43), `npm.cmd run build` (zero TypeScript errors and successful Vite build).
3. Stop old servers; `npm.cmd run dev` and `npm.cmd run web` in separate terminals. Open http://localhost:5173/analytics.
4. Repeat core dashboard, player, match timeline, team, season and venue regression checks from Sprint 4.
5. Compare `a=713&b=659`, verify Kohli 8004 runs and Raina 5528, then filter season/phase and check warnings. Use player search and profile links.
6. Matchup `batter=713&bowler=1`, check total, season/phase breakdown, dismissal types, links; same-player selection should return 400. Try a no-encounter pair.
7. Record Finder batting default, bowling default, strike-rate and economy sort, dot_pct raw path, min balls, pagination, filtered URL, empty states, invalid range. Use browser Back and refresh; ensure selected IDs persist.
8. Trends, phase, toss and chases: chart values, denominators, filters, low sample text, phase links. Consistency: player 713, date/phase filter, mean/SD/CV and links.
9. Test light/dark mode and 375x812 viewport, table scrolling, chart controls and responsive filters. Check console and HTTP errors (intentional invalid requests may produce 400/404).
10. Preserve actual test/build logs and report failures before proceeding to Sprint 6.
