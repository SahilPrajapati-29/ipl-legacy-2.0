# Sprint 8 — production-ready source release candidate

This cumulative release extends the exact supplied Sprint 7 ZIP. The previous local acceptance (87 tests, browser walkthrough and live Gemini confirmation) was reported by the project owner. No remote credentials were received and no Cloudflare deployment or paid account was created.

## Implemented

- Worker-first static assets + API gate, default disabled public/indexing flags, gated manifest and deploy script.
- 120 reproducible immutable responses, 413,092 bytes of compact JSON, generated through the canonical SQLite queries; versioned per-location Cloudflare Cache API for public successful GETs.
- Separate D1 operational budget database, atomic UTC-day admission requests/units + settlement using observed D1 row-read metadata; per-request query/row caps; approximate edge per-client rate limiter; existing persistent Pacific-day Gemini budget preserved.
- Secure headers, bounded URL/AI bodies, no shared AI/text search cache, cross-origin write prevention, production consent flag, graceful 429/503, no exposed credentials. This is a modest portfolio deployment, not a denial-of-service guarantee or security certification.
- Responsive homepage hero, visual hierarchy, card/table polish, keyboard focus/skip link, 1180px collapsible navigation, data/privacy page, per-page title and description, favicon, React error boundary, unknown-route 404, dynamic robots and sitemap with indexing off by default.
- Windows-compatible deployment/preflight scripts, bulk D1 seed validation, production smoke checks, API/architecture/maintenance/data-rights guides, source-only repository precautions, resume/interview/demo guide and editable portfolio presentation.

## Compatibility

The original 87 tests, all 34 method/path declarations, all 19 AI tools, all CSVs, SQLite database, D1 seed, analytics schema, statistical engines, model artifacts and inference engine are preserved. No database migration to the cricket archive, no new npm dependencies. `database/edge_budget.sql` applies only to the separate operational DB. `npm run deploy` is intentionally replaced with the gated script. `wrangler.toml` now disables public routes and previews until the release manifest is completed. Production rejects duplicate parameters and non-GET methods except AI POST; direct local Node API retains previous contracts.

## Actual verification in this execution environment

| Suite | Executed | Outcome |
|---|---:|---|
| Original Python tests | 20 | 20 passed |
| Original Node query/ML/AI tests | 58 | 58 passed |
| New production handler tests | 11 | 11 passed |
| New deployment manifest/artifact tests | 4 | 4 passed |
| Original Hono HTTP integration tests | 9 | Pending (dependency installation blocked) |
| New production/Hono integration tests | 2 | Pending (dependency installation blocked) |
| **Total defined** | **104** | **93 passed; 11 HTTP pending** |

- Strict standalone TypeScript check of production, shared statistical, AI and inference modules passed. Full React type checking/Vite build and Wrangler runtime/dry-run are pending because offline npm cache lacked Hono/React/Wrangler dependencies and an online install timed out. Syntax diagnostics are not equivalent to a build.
- SQLite integrity/foreign key checks passed, all 26 tables reconciled in fresh local seed import, eight key tables compared row by row, original CSV hashes validated, seed max complete SQL statement 12,718 bytes (<100,000 limit). Remote D1 import is untested.
- Snapshot report: 120 routes and SHA-256-bound data. Deployment check validates 11 artifact hashes. A real command `node scripts/deploy.mjs deploy` was rejected with the expected missing-rights manifest message before any remote action.
- Model artifacts are identical to Sprint 6/7: held-out logistic ROC-AUC 0.8726, Brier 0.1479, ridge MAE 18.07 runs, 50 Python–TypeScript parity fixtures; no retraining.
- Reports: `output/sprint8_query_tests.txt`, `sprint8_regression_tests.txt`, `sprint8_production_tests.txt`, `sprint8_deploy_tests.txt`, `sprint8_archive_check.txt`, `sprint8_artifact_manifest.json`, `sprint8_snapshots.json`, `sprint8_compatibility.txt`, `sprint8_typecheck.txt`, `sprint8_syntax_check.txt`, `sprint8_npm_install.txt`, `sprint8_npm_online.txt`. The smoke script is supplied, not executed against a remote site.

## Final acceptance checklist

- [ ] Reuse verified lockfile, install unchanged packages.
- [ ] 20/20 Python and 84/84 Node tests; zero TS errors; production build.
- [ ] Local HTTP smoke and all prior Sprint 1–7 browser routes; new homepage, About page, error handling, responsive layout and metadata.
- [ ] Local Wrangler preview (optional), production-mode smoke; verify CSP does not break JS/charts, rate-limit binding, actual 404 and D1 adapter.
- [ ] Verify original dataset source and licence, record permission and required attribution; keep all derived data private until then.
- [ ] Confirm Cloudflare Workers Free and sufficient D1 capacity, prepare manifest, create fresh databases; remote import, verify counts/hash metadata, dry-run and deploy.
- [ ] Remote smoke, browser walkthrough, D1 rows-read metadata/Workers CPU/quotas, cache hit behavior and error paths.
- [ ] Optional free Gemini secret/consent and live test; no paid billing; verify fallback.
- [ ] Optional SEO indexing only after successful rights/remote review; review source-only GitHub publication.

## Decisions and limitations

No claim of public deployment, official NRR, verified dataset licence or live scores. Venue aliases, 29 source overs, observed rosters, inferred boundary flags, optional Dream XI and simplified Monte Carlo limitations remain. Static assets are deliberately Worker-first to protect derived data before rights approval, so static requests use Worker quota. Cloudflare free plan has hard limits; local latency and admission units are not equivalent to billed rows. Per-location cache/rate limits and shared D1 ledger reduce exposure, not guarantee availability against abuse. Model baselines and optional Gemini tool selection are not general-purpose forecasts or unrestricted AI. SEO is limited to a client-rendered SPA and optional sitemap/metadata, not guaranteed indexing. Final Sprint 8 sign-off requires the user's local and remote verification.
