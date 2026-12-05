# Sprint 4 release notes

## Scope and compatibility
Cumulative release based on Sprint 3. The original 20 Python and 21 Node tests are retained; nine new query tests and one new HTTP test are added. No schema, seed, dependency range or cricket rules changes. Existing endpoints remain intact. Global team search now opens franchise profiles; filtered match browsing remains available from each profile.

## Statistical definitions
- Franchise season wins/losses/undecided use existing all-stage team_season_stats. Titles use recorded finals, not inferred points-table winners.
- Head-to-head includes both home/away ordering and every recorded outcome. Undecided means neither selected team recorded as winner.
- League standings use league_standings, exclude playoffs, award points as in Sprint 1. No official NRR, no official ranking within tied points. Season leaderboard tied totals ordered by player ID, not award tie-breaks.
- Franchise player totals aggregate scorecards for the corresponding batting or bowling team, excluding super overs. Venue leaders aggregate regular innings at original venue IDs. Venue aliases not reconciled.
- Eligible venue chase percentage includes decisive runs/wickets results, second innings present, winner recorded, method NULL; excludes D/L and tied matches. Average first-innings score includes shortened matches. Observed rosters are not official squads.
- All results are archive-derived, not externally certified. Data source licensing, 29 anomalous overs, D/L rules and official NRR remain open. No live scores, AI keys or paid services.

## Local verification
From the extracted folder, run npm.cmd install, python -m unittest discover -s tests -v, npm.cmd test, npm.cmd run build. Start npm.cmd run dev and npm.cmd run web in separate terminals. Expected: 20 Python and 31 Node tests. In this environment 20 Python and 24 Node query tests passed; seven HTTP tests not run because npm install timed out. Syntax-only checks passed for 16 TS/TSX files. No full typecheck/build/browser verification or remote deployment performed. See output/sprint4_* reports.

## Browser acceptance
- Confirm all original pages, scorecards, timeline and player form still work.
- Teams: open CSK profile; check aliases, season results, titles, leader links, roster season selection and filtered match link.
- Compare two teams, reverse selection and check counts swap; same team should be rejected. Share URL with a/b parameters.
- Seasons: browse 2008 and 2024; check playoff exclusion, points table caveat, leaderboard links and final match links.
- Trophy cabinet: 17 finals, 2024 winner Kolkata Knight Riders.
- Venues: search, open profile, inspect yearly charts, chase denominator, leaders and recent matches.
- Check invalid IDs, mobile layout, keyboard navigation, dark/light theme and global team search.

## Deployment
Unchanged Wrangler template and Store interface. Cloudflare D1 remote execution and quota performance remain unverified. No billing enabled. Confirm redistribution rights before any public release.
