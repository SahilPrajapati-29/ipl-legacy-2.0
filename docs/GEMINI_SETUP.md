# Gemini setup — strict free tier

1. Go to https://aistudio.google.com/ and create/select a project eligible for the Gemini API Free tier. Do not link a paid billing account, purchase credits, or enable automatic billing. Check the model's rate limits in AI Studio. If unavailable, keep local mode enabled (AI_ENABLED=false).
2. Create an API key in that project. Never paste it into a chat, public repo, screenshot, or VITE_ variable.
3. From the project root, PowerShell:

```powershell
Copy-Item .env.example .env
notepad .env
```

Set these values privately in `.env` after verifying free-tier eligibility:

```dotenv
AI_ENABLED=true
AI_FREE_TIER_CONFIRMED=true
GEMINI_API_KEY=PASTE_YOUR_OWN_KEY_HERE
GEMINI_MODEL=gemini-3.1-flash-lite
AI_DAILY_REQUEST_LIMIT=10
```

Alternative allowlisted model: `gemini-3.5-flash-lite` (verify its availability in your project first). Set daily request limit no higher than your actual free allowance. App caps at 20. These safeguards do not check actual Google billing status; do not enable on a billed project. To disable provider use set `AI_ENABLED=false` and restart backend.

4. Restart the local API server with `npm.cmd run dev`; frontend uses `npm.cmd run web`. Check `http://localhost:8787/api/v1/ai/status` (never displays key). Open `http://localhost:5173/ai`, consent to sending your question to Google, select language and submit a supported question. A successful Gemini-selected response is labelled as such. A local fallback is not proof of working Gemini credentials. Check AI Studio usage for actual free-tier requests. Do not send personal data; free-tier prompts may be used to improve Google products.

5. For Sprint 8 cloud deployment only: keep AI disabled initially. If enabling later, create a separate free D1 quota DB, initialize `database/ai_budget.sql`, and add this second D1 binding to `wrangler.toml` with the actual database ID:

```toml
[[d1_databases]]
binding = "AI_BUDGET"
database_name = "ipl-legacy-ai-budget"
database_id = "YOUR_REAL_FREE_D1_ID"
```

Use Cloudflare secret management for `GEMINI_API_KEY` (`npm.cmd exec -- wrangler secret put GEMINI_API_KEY`); configure `AI_ENABLED`, `AI_FREE_TIER_CONFIRMED`, `GEMINI_MODEL`, `AI_DAILY_REQUEST_LIMIT` as Worker variables. Never commit `.env` or `.dev.vars`. Cloud quota DB has to exist; otherwise provider requests stay disabled. Keep one quota DB per deployment and do not delete/reset it to bypass the cap. Cloud execution and public abuse safeguards remain pending Sprint 8. No Cloudflare account or resources created by this release.
