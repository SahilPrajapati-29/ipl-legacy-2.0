# Sprint 3 release notes

Database and source CSV files unchanged. Shared Store interface and original endpoints preserved; match batting rows now also return dismissal_kind. Two additive endpoints return match timeline and last ten regular innings per discipline. No new dependencies or paid services.

Observed partnership segments group unordered batter/non-striker pairs, close on team wicket or pair change, and include extras. They do not claim official partnership attribution, especially retirement and penalty cases. Cumulative graphs use inferred legal balls and source over groups; no corrections to anomalous overs. 4/6 filter refers to batter runs rather than verified physical boundaries. No live data. Recent form is relative to the archive, not today. Dismissal kind is the recorded event kind, not full official dismissal text. All historical innings reconciled with stored aggregates, not independently with official scorecards.

Verification: 15 query tests and 20 Python tests passed. Six HTTP tests included but not executed; full frontend build and browser tests pending due to npm access. Public deployment and redistribution rights remain unresolved. User reported Sprint 2 local verification; this does not prove Sprint 3 runtime verification.
