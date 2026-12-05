# API reference — IPL Legacy 2.0

All endpoints use `/api/v1` and return JSON. The local API listens on `127.0.0.1:8787`; the public Worker uses the same origin as the frontend. The 34 existing endpoint method/path declarations are unchanged from Sprint 7. Examples are for the historical archive only.

| Method & path | Parameters / example | Response summary |
|---|---|---|
| GET `/health` | none | `status`, `coverage` |
| GET `/dashboard` | none | counts, seasons, batting/bowling leaders, latest archive matches |
| GET `/players` | `q`, `limit`, `offset` | `items`, `total`, `limit`, `offset` |
| GET `/players/:id` | `/players/713` | profile, batting/bowling career and season records |
| GET `/players/:id/form` | `/players/713/form` | last ten observed regular innings per discipline |
| GET `/matches` | `season`, `team`, `q`, `limit`, `offset` | paginated match summaries |
| GET `/matches/:id` | `/matches/335982` | metadata, innings summaries and scorecards |
| GET `/matches/:id/timeline` | `/matches/335982/timeline` | innings events, falls, observed partnerships and over stats |
| GET `/search` | `q=Kohli` | matching players, matches and franchises |
| GET `/teams` | none | franchise IDs and names |
| GET `/teams/:id` | `/teams/1` | profile, seasons, titles, aliases, leaders |
| GET `/teams/:id/seasons` | `/teams/1/seasons` | team season stats |
| GET `/teams/:id/players` | `/teams/1/players?season=2024` | observed players (not official squads) |
| GET `/teams/head-to-head` | `a=1&b=2` | two teams, meetings and outcome counts |
| GET `/seasons` | none | years and match counts |
| GET `/seasons/:year` | `/seasons/2024` | season profile, standings, leaders, playoffs |
| GET `/seasons/:year/standings` | `/seasons/2024/standings` | league points, not official NRR/tie-break order |
| GET `/seasons/:year/leaderboards` | `/seasons/2024/leaderboards` | top batting and bowling totals |
| GET `/seasons/:year/playoffs` | `/seasons/2024/playoffs` | non-league matches |
| GET `/venues` | none | recorded venue directory |
| GET `/venues/:id` | `/venues/1` | venue profile, trends, leaders and chase denominator |
| GET `/trophies` | none | 17 recorded final winners |
| GET `/analytics/compare` | `a=713&b=659`, common filters | matched batting/bowling stats, phase breakdowns and sample threshold |
| GET `/analytics/matchups` | `batter=713&bowler=1`, common filters | encounter totals, seasons, phases, dismissals and matches |
| GET `/records/batting` | `metric=strike_rate&phase=death&min_balls=200`, common filters | ranked `items`, filters, source, offset, `hasMore` |
| GET `/records/bowling` | `metric=economy&min_balls=500`, common filters | ranked `items`, filters, source, offset, `hasMore` |
| GET `/analytics/scoring-trends` | common filters | season aggregates, average runs, strike rate, economy |
| GET `/analytics/phases` | common filters | season-phase aggregates |
| GET `/analytics/toss` | `from`, `to`, `venue`, `opposition` | eligible matches, wins and rates |
| GET `/analytics/chases` | `from`, `to`, `venue`, `opposition` | target buckets with eligible matches/wins/rates |
| GET `/analytics/consistency` | `player=713`, common filters | mean, SD, CV and observed striker innings |
| GET `/ai/status` | none | enabled, mode, model, dailyLimit, coverage (no key) |
| GET `/ai/capabilities` | none | list of 19 tool declarations |
| POST `/ai/ask` | JSON body below | mode, grounded message, evidence, optional notice/cached |

## Parameters

IDs refer to normalized records in this exact archive. Numeric query parameters are validated as integers; unsupported or nonexistent records return errors. Season range is 2008–2024. `q` max 80 characters; list page `limit` 1–50 and `offset` 0–10,000; records page default 25 and `offset` 0–1,000. Common filters: `from`, `to`, `phase` (`all`, `powerplay`, `middle`, `death`), `venue`, `opposition`, `innings` (1 or 2) and `min_balls` (1–10,000, where used). Omit unused filters. Compare/matchup IDs must differ. Toss and chase reject non-all phases and innings filters. Batting ranks: runs, average, strike_rate, fours, sixes, dot_pct. Bowling ranks: wickets, economy, average, strike_rate, dot_pct. Undefined metrics are JSON null, not zero.

## AI request

```json
{"question":"Compare Virat Kohli and Suresh Raina","language":"en","history":[]}
```

- Question up to 600 characters. Language `en`, `hi` or `gu`. Optional history at most four previous question strings of at most 600 characters each. Structured tool bypasses Gemini; unexpected fields are rejected.
- In the public Worker, sending `X-IPL-AI-Consent: yes` is required for natural-language external provider use; the website supplies this after opt-in. Without this header the request remains local even if the provider is configured. Gemini remains disabled by default. No provider key is sent by the frontend.

```json
{"question":"Explain this chase","language":"gu","tool":{"name":"explain_chase","args":{"runs":145,"balls":90,"wickets":4,"target":190}}}
```

`Content-Type: application/json` required. Evidence consists of `{title,url,data}` entries linking back to the archive. The API never displays provider-generated numerical prose. An unsupported/ambiguous question may return 200 with an empty evidence list and explanatory notice.

| Tool | Required arguments | Optional arguments |
|---|---|---|
| `search_cricket` | `query` | none |
| `get_player_profile` | `player` (ID or unique name) | none |
| `compare_players` | `a`, `b` (IDs or unique names) | common filters |
| `get_matchup` | `batter`, `bowler` (IDs or unique names) | common filters |
| `get_batting_records` | none | common filters, metric, limit (up to 20) |
| `get_bowling_records` | none | common filters, metric, limit (up to 20) |
| `get_match_scorecard` | `id` | none |
| `get_season_final` | `year` | none |
| `get_team_profile` | `id` | none |
| `get_head_to_head` | `a`, `b` (team IDs) | none |
| `get_season_leaders` | `year` | none |
| `get_venue_stats` | `id` | none |
| `get_chase_stats` | none | from, to, venue, opposition |
| `get_toss_stats` | none | from, to, venue, opposition |
| `get_consistency` | `player` | common filters |
| `get_phase_stats` | none | common filters except min_balls |
| `get_scoring_trends` | none | common filters except min_balls |
| `explain_chase` | `runs`, `balls`, `wickets`, `target` | none |
| `explain_score` | `runs`, `balls`, `wickets` | none |

Prediction states are ordinary 20-over innings only. Invalid, tied and unsupported states are handled by the shared model engine; outputs may be null. See Sprint 6 evaluation report.

## Production HTTP behavior

| Status | Meaning |
|---|---|
| 200 | Success or documented AI fallback |
| 400 | Invalid input, malformed JSON, oversized URL or duplicate query fields (cloud) |
| 403 | Cross-origin POST denied |
| 404 | Missing resource / route |
| 405 | Unsupported method (cloud GET/AI POST only) |
| 413 | Oversized JSON request |
| 429 | Edge or dynamic database budget reached; check Retry-After |
| 503 | Rights gate, unavailable database/binding or service budget failure |
| 500 | Unanticipated application error; no sensitive error details |

Public immutable statistics may use shared cache; AI endpoints, text-search requests, errors and authenticated requests are not shared-cached. `X-IPL-Cache` is `SNAPSHOT`, `HIT`, `MISS` or `BYPASS` when relevant. `X-IPL-DB-Queries` and `X-IPL-DB-Rows` are observed cricket-query measurements, not account billing totals (unknown if metadata absent). See production architecture. The Node/Vite local servers retain the previous API headers and do not require cloud bindings.
