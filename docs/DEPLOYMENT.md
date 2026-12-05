# Sprint 8 deployment handbook — Windows, ₹0

## What is and is not complete

The cumulative private project, gate, edge cache, quota code, SQL seed, local verification, deployment commands and smoke tests are supplied. No Cloudflare account, database, secret or public site was created in this environment. Wrangler/remote D1 and browser checks remain pending. Use the free plans exclusively; do not provide payment details or enable paid Workers/Gemini billing to resolve limits.

Official references checked for this release (2026-12-05):
- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/best-practices/import-export-data/
- https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://developers.cloudflare.com/workers/runtime-apis/cache/
- https://developers.cloudflare.com/workers/static-assets/routing/worker-script/

Workers Free advertises 100,000 Worker requests/day, D1 Free 5 million rows read/day, 100,000 rows written/day, 500 MB per DB, 5 GB total and up to 10 databases. D1 free daily limits reset at 00:00 UTC; accounts may be constrained by other workloads. Workers Free also has CPU/subrequest limits; D1 Free permits at most 50 D1 queries per Worker invocation. Cloudflare's platform limits are the ultimate cost/availability protection. This app's limits are conservative controls, not guarantees of resource availability. Recheck official terms and the actual dashboard before launch. Static assets are intentionally worker-first for the release gate; these requests invoke the Worker.

## A. Local acceptance (no cloud resources)

1. Follow README to install dependencies, reusing your verified Sprint 8 lockfile if available. Keep the earlier folder unchanged. Do not copy `.env` into a public repository or ZIP.
2. Run `python -m unittest discover -s tests -v`, `npm.cmd test`, `npm.cmd run build`, `npm.cmd run release:check`. Expected 20 Python and 88 Node tests. `npm.cmd run test:queries` is the 77 dependency-free query/engine/production/deploy tests.
3. Verify browser routes and `npm.cmd run smoke -- http://localhost:5173` with both local servers running. Local Node/Vite retains existing behavior and does not enforce Cloudflare quotas.
4. Optional Wrangler local emulation (does not contact remote D1). After build:

```powershell
node scripts/deploy.mjs preview-import
npm.cmd run preview:cloud
```

`preview-import` seeds the two local D1 bindings; it rejects non-empty cricket databases. If re-running, use an already imported local DB or back up and remove only the local `.wrangler` state first. Preview uses loopback port 8790, `--local`, and simulates the two rights flags only in local development; the template still disables public routes, previews, indexing and external AI. Do not change `--local` to `--remote`. In another terminal:

```powershell
npm.cmd run smoke -- http://127.0.0.1:8790 --production
```

Check rate-limiter emulation support in your installed Wrangler version (`npm.cmd exec -- wrangler --version`). If emulation or dry-run fails, investigate rather than changing the worker to fail open. The private template intentionally uses placeholder UUIDs. Local Node/Vite is the supported offline fallback. The pure production tests simulate D1, not the Cloudflare runtime.

## B. Public release prerequisites

**STOP if redistribution rights are unverified.** Complete [DATA_RIGHTS.md](DATA_RIGHTS.md) and any required attribution. Make a private note of the permission evidence. Check that your Cloudflare account is on Workers Free and has no paid billing enabled. Use an account with sufficient free D1 database capacity. Confirm you can keep the Google AI Studio project on a free tier if optional Gemini will be enabled. Do not create cloud resources before the rights decision.

## C. Cloudflare account and D1 databases

Only after the prerequisites above, log in with the locally installed Wrangler binary:

```powershell
npm.cmd exec -- wrangler login
npm.cmd exec -- wrangler whoami
npm.cmd exec -- wrangler d1 create ipl-legacy
npm.cmd exec -- wrangler d1 create ipl-legacy-budget
```

Use fresh empty databases; if you have existing databases, do not overwrite them. Record each returned UUID. In Cloudflare dashboard set up the free `workers.dev` subdomain. No paid domain is necessary. Your intended URL is `https://ipl-legacy.<your-subdomain>.workers.dev`.

```powershell
Copy-Item deployment.example.json deployment.local.json
notepad deployment.local.json
```

Enter the two distinct D1 UUIDs, the actual HTTPS URL, an unused positive rate-limit namespace ID in your account, and **only after verification** set `dataRightsConfirmed` and `freePlanConfirmed` to true with `datasetSource` and `redistributionEvidence` filled. Keep `indexingEnabled`, `aiEnabled` and `aiFreeTierConfirmed` false for initial deployment. Do not enter any API key into this JSON. Keep daily units at or below 3,500,000, requests at or below 600, Gemini limit at or below 20. Lower is allowed.

```powershell
npm.cmd run release:check
node scripts/deploy.mjs configure
node scripts/deploy.mjs import
node scripts/deploy.mjs verify
```

`configure` generates `wrangler.release.toml` locally. `import` checks the cricket DB is empty before invoking `wrangler d1 execute DB --remote --file output/d1_seed.sql`, then initializes `AI_BUDGET` with `database/edge_budget.sql`. It verifies remote counts and source hash metadata. The seed is approximately 21.5 MB, with maximum SQL statement 12,718 bytes, below the 100,000-byte limit. The local replay test covered 26 table counts and 8 exact row comparisons; this does not prove D1 compatibility. Use the official bulk file import path; Cloudflare's D1 free quota enforcement changelog specifies bulk REST imports/exports are exempt from daily limits, whereas normal SQL writes are counted. If Wrangler refuses the import, stop and investigate using official docs. Do not change the plan or repeatedly insert batches that exceed the free quota. Partial imports are not silently overwritten; verify or use a new empty authorized database.

## D. Dry run and deploy

```powershell
npm.cmd run build
node scripts/deploy.mjs dry-run
npm.cmd run deploy
```

The guarded deploy checks artifact hashes, the private rights/free-plan manifest, remote archive counts, hash metadata and quota tables before deploying. It enables the intended `workers.dev` origin only in the generated config, with previews disabled. The original `wrangler.toml` remains safe by default. No automatic publishing is done by `npm install`, tests, build or preview. Do not bypass the gated script by manually running `wrangler deploy --var ...`.

After Wrangler returns a deployment URL, confirm it matches the manifest, then test the live site:

```powershell
npm.cmd run smoke -- https://ipl-legacy.YOUR-SUBDOMAIN.workers.dev --production
```

Substitute your own URL. Smoke checks cover HTML + JS assets, security headers, dashboard snapshot, D1 player/match/timeline queries, franchises, 2024 season, record finder, 19 tools, prediction parity without Gemini, error responses, SPA deep link, unknown route 404, robots/sitemap and cross-origin denial. It waits between check groups to avoid excessive rate-limit usage. Run it on a quiet deployment before opening it to visitors. It consumes some quota, not API credits. A successful smoke does not prove all 34 routes or real browser behavior; repeat the prior acceptance walk-through and inspect D1 `rows_read`/Workers CPU metrics. Stop if errors indicate quota exhaustion.

## E. Optional Gemini in production

Do this only after the baseline site works. Use a free-eligible Google AI Studio project with paid billing disabled. See [GEMINI_SETUP.md](GEMINI_SETUP.md). In the private manifest set `aiFreeTierConfirmed:true` and leave `aiEnabled:false` temporarily. Choose a reviewed free-eligible model from the existing allowlist and confirm the actual quota; lower the daily limit as needed (default 10, max 20).

```powershell
node scripts/deploy.mjs secret
```

This uses `wrangler secret put GEMINI_API_KEY --config wrangler.release.toml` with an interactive prompt. Paste the key privately in the prompt, not into a shell argument, JSON, Git, screenshot or `VITE_` variable. Never send it to a collaborator. After the secret is set, change `aiEnabled:true` in the manifest and redeploy via `npm.cmd run deploy`. If Gemini is disabled, the website still works. The provider daily budget is persistent in the separate D1 table, reserved before every external request and not refunded for failure. The production AI UI sends a consent header only when the user explicitly opts in. A direct tool or request without consent uses local interpretation; smoke tests never call Gemini.

Open `/ai`, verify the free-tier disclosure, and ask one question. Check `Gemini-selected tool`, actual evidence and provider usage in AI Studio. If quota/credentials fail, leave it in local mode. Do not upgrade billing.

## F. Optional indexing and portfolio launch

Only after successful remote and browser verification and rights/attribution review, set `indexingEnabled:true` and redeploy. `/robots.txt` and `/sitemap.xml` use the real origin, while parameterized/ID/AI/API/unknown pages receive noindex. Indexing is not guaranteed; this is a client-rendered SPA, not server-rendered per-record SEO. No Search Console or other third-party tools required.

## G. Emergency pause / rollback

- To halt public traffic, use the Cloudflare dashboard to disable the `workers.dev` route/Worker and preview routes, or delete the deployment if necessary. This is preferred if rights change, because it avoids re-uploading restricted data. Purge caches if necessary. Keep local copies privately; previous downloads cannot be retracted.
- To disable Gemini without removing the cricket site, set `aiEnabled:false` and use the gated deployment command, then delete or rotate the secret in the dashboard as needed. If rights are unresolved, disable the site instead of redeploying it.
- For software rollback, use a previous **approved Sprint 8.1** deployment (with working data download) in Cloudflare; never roll back to Sprint 7's ungated worker. Recheck rights and config first. The original Sprint 7 ZIP is the local rollback.
- Reaching free limits should mean degraded service/temporary unavailability, not paid upgrade. Check official dashboard usage; quotas are account-wide. Do not assume the app budget exactly equals billable rows.

## Sprint 8.1: data download preflight

Read [Phase B](DATA_RIGHTS.md) and [DATA_LICENSE](../DATA_LICENSE.md) before attesting rights. Run `python scripts/package_database.py` (optional if unchanged), then `npm.cmd run build` and `npm.cmd run release:check`. The deploy script verifies the data-only ZIP and its inputs; preview, dry-run and deploy also verify the built copy. Test `/downloads/ipl-legacy-database.zip` using the smoke script; it is served by static assets behind the same release gate, not by D1. Keep attribution and access available on the public site. No extra host or GitHub release is required.
