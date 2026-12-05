# IPL Legacy 2.0 — Sprint 6 release notes

## Scope and compatibility

Built from the supplied Sprint 5 ZIP (Windows sign-off reported by user). All 31 previous endpoints, shared Store, Hono application, local read-only SQLite adapter, D1 adapter, historical database, schema, scoring rules and dependency declarations remain unchanged. No new API is required: match replay reuses the match detail and timeline APIs. All 63 old test cases are retained; ten new Node tests exercise the browser engine and model artifacts. New routes are lazy-loaded. No live cricket API, paid service, AI key or hosted Python service. Optional Dream XI builder deferred; Gemini remains Sprint 7. No remote deployment performed.

## Model card

Data: original historical archive, seasons 2008–2024. Start with 1,047 ordinary decisive matches (no special method, target allocation 120, no super over, positive target and recorded winner). Exclude 35: 27 anomalous legal-count candidates, two incomplete first innings, six incomplete unsuccessful chases. Eligible: 1,012 matches. Both innings must exist; verify target equals first-innings runs + 1 and second innings winner consistency, enforce legal-ball and wicket bounds and completion checks. Exclusions are retrospective data-quality decisions; they may bias the evaluation population. No source rows are modified. `output/sprint6_match_splits.json` contains the exact match IDs used; tests check seasons and disjointness. All fitted scalers, estimators and simulation frequencies use training years only. Player DNA is descriptive, computed over the full archive, not used in prediction.

| Split | Seasons | Matches | Chase snapshots | Score snapshots |
|---|---|---:|---:|---:|
| train | 2008–2019 | 703 | 79079 | 76407 |
| validation | 2020–2021 | 110 | 12330 | 11989 |
| test | 2022–2024 | 199 | 22303 | 21625 |

| Split | Chase Brier | Log loss | ROC-AUC | Score MAE | Score RMSE | Score R² |
|---|---:|---:|---:|---:|---:|---:|
| train | 0.1469 | 0.4400 | 0.8704 | 15.17 | 20.40 | 0.5143 |
| validation | 0.1367 | 0.4241 | 0.8783 | 15.96 | 20.62 | 0.5381 |
| test | 0.1479 | 0.4517 | 0.8726 | 18.07 | 23.93 | 0.4671 |

Held-out baseline Brier: 0.2516 (constant training snapshot prevalence); model: 0.1479. Held-out baseline score MAE: 26.22 (current run rate projected to 120 legal balls); model: 18.07. Full calibration bins and sample counts in `output/sprint6_model_evaluation.json`.

Logistic regression: StandardScaler on training features, C=1, max_iter=2000, fixed seed 42. Chase features: current runs, legal balls completed, wickets lost, current run rate (zero-ball denominator clamped to 1), target, runs required, required run rate. Initial state plus snapshots after legal balls 1–119, while chase still ongoing. Ridge regression: alpha=10, training-only scaling, current runs, legal balls completed, wickets, current run rate. Nonterminal legal-ball snapshots 6–114. No final score/result, future delivery, final innings length, or player/team identifiers as features. Final scores and match winners serve only as supervised labels. Model settings fixed in advance; no validation/test tuning. Both models use ordinary T20 innings only; extrapolated/extreme states and shortened matches are outside evaluated distribution. First-innings estimates clipped to current score. Early/late nonterminal first-innings states outside legal balls 6–114 return unavailable. Completed innings return current final score. Chase terminals return 1 for target achieved, 0 for loss, null for tied regulation chase; tie/super-over outcome is not predicted. Logistic model is conditional on historical decisive chases, not a three-outcome calibrated model. Match-level chronological splitting avoids match overlap, but metrics are snapshot-weighted and correlated within matches. No confidence intervals or causal claims. Model estimates may be used after illegal deliveries in the replay, which are not separately evaluated as training snapshots.

Monte Carlo: draw joint (runs, team wicket, legal ball) events from training chase distributions conditioned on legal-ball phase (0–35, 36–89, 90–119). Independent sampling within phase, not conditioned on player/team/venue/target/wickets. Stop on target achieved, ten wickets, 120 balls or 2,000 attempts; report wins, losses, ties and unfinished separately. Seeded deterministic PRNG, 1–3,000 trials. It is an illustrative simulator, not a calibrated forecasting model; no independent accuracy claim. Seed is shareable in URL.

Player DNA: minimum 300 balls per discipline and defined batting/bowling average; batting features strike rate, average, fours/sixes per 100 balls, dismissals per 100 balls. Bowling features economy, average and strike rate. Standardize across eligible archive careers separately by discipline; rank cosine similarity, exclude self and undefined zero-vector similarity, tie-break by ID. 168 batting and 190 bowling profiles. Scores from −1 to 1 are similarities, not probabilities; correlated metrics and era effects are limitations. No position/role or playing style metadata inferred.

## Browser acceptance checklist (Windows)

1. Preserve Sprint 5 directory. Extract cumulative ZIP into its own folder. Reuse locally verified Sprint 5 lockfile if compatible (root name and packages[''].name must be `ipl-legacy-sprint6`). `npm.cmd install`.
2. `python -m unittest discover -s tests -v` => 20 tests. `npm.cmd run test:queries` => 45 tests. `npm.cmd test` => 53 tests, including 8 Hono HTTP integration tests. `npm.cmd run build` => zero TS errors + Vite build. Full acceptance remains pending locally.
3. Stop older servers; `npm.cmd run dev` and `npm.cmd run web` in separate terminals. Check prior routes and APIs.
4. `/lab`: six cards; open every module. `/lab/replay`: selection list should not show winners/scores; search, season and pagination. `/lab/replay/335982`: starts 0/0, result hidden; next/previous, restart, pause, speed, slider, next recorded over/innings, prefix batting/bowling scorecards; final innings scores 222, 82. Result appears only when revealed or at end. Reload resets position and result hidden. Check a recorded super-over match and a match with no deliveries. Predictions appear only for supported chase states; source anomalies remain unmodified. Browser receives complete historical data even when result is visually hidden.
5. `/lab/chase`: test target reached, completed loss, tied regulation, ongoing state, invalid negative/fractional numbers. `/lab/score-predictor`: test legal balls 60, 0, 115, 120 and ten wickets. `/lab/simulator`: same inputs and seed reproduce counts; all outcomes sum to trials; test another seed. Invalid trial/seed values rejected. Browser back/reload preserves applied inputs through URL.
6. `/lab/player-dna?player=713`: Kohli profile, ten neighbors, minimum 300 balls, self excluded. Switch bowling; search players; unqualified selection shows empty state. `/lab/models`: metrics, chronological split, calibration chart, denominator table and caveats.
7. Verify player profile links and match replay links. Verify Sprint 5 tables show plain years and match IDs, and CV with up to three decimals. At 375×812, open/close Menu, select routes and confirm no page-wide overflow, dark/light toggle and table scrolling. Verify browser console and unexpected HTTP errors.

## Verification performed here

20 Python regression tests and 45 Node query/engine tests passed. New engine tests include 50 predictions from held-out scikit-learn snapshots, with max absolute error 2.842170943040401e-14; all 2,217 innings reconciled against the existing timeline. Strict TypeScript standalone check for lab engine + advanced/query modules passed. All 22 TS/TSX files passed transpile syntax checks. npm offline dependencies unavailable, online installation timed out. Full frontend type check, Vite build, eight HTTP tests and actual browser walkthrough must be performed locally. No claim of browser/runtime or remote D1 sign-off.

## Remaining deployment constraints

Unknown original dataset redistribution license (including derived model artifacts), 29 source overs with >6 inferred legal balls retained, specialized D/L/shortened rules, official NRR, player/venue alias reconciliation, inferred boundaries, Cloudflare D1 remote compatibility and quota/abuse safeguards remain open. Replay uses only existing read-only endpoints; no server-side simulation or inference requests. All public free-tier availability and limits must be verified before launch. No paid services used.
