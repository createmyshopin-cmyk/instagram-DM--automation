# Deployment (Supabase + Git + Vercel)

## Phase 4 — Production wiring (no Meta)

Phase 4 is **infrastructure only**: connect Supabase, Git remote, and Vercel; **Instagram / Meta is Phase 5**.

### 1. Supabase (staging or production)

1. Create a project at [supabase.com](https://supabase.com).
2. Run migrations from `supabase/migrations/` (SQL editor or CLI: `supabase db push` / `supabase db reset` for local).
3. **Authentication → Providers:** use Clerk JWTs via the Supabase integration (JWT template `supabase` with `org_id` claim) — see `lib/supabase/jwt.ts`.
4. Confirm RLS: tenant isolation tests live under `tests/`; spot-check in the Supabase SQL editor with a JWT or service role scoped by `organization_id`.

### 2. Git

1. Commit and push this repo to GitHub, GitLab, or Bitbucket.
2. Use PRs; enable branch protection if you want merge queues.

### 3. Vercel

1. **Import** the Git repository — framework **Next.js**, root **`.`**.
2. **Environment variables** (Production and Preview): mirror `.env.example` with real values:
   - **Clerk:** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`
   - **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - **App:** `NEXT_PUBLIC_APP_URL=https://<your-vercel-domain>` (Preview URLs change; Production should be your canonical domain)
   - **Phase 5 (later):** `META_*`, `META_WEBHOOK_VERIFY_TOKEN`, `AUTOMATION_RUN_SECRET`, optional `CRON_SECRET`, optional Upstash
3. **Clerk webhook:** `https://<production-domain>/api/webhooks/clerk` — Svix signing secret → `CLERK_WEBHOOK_SECRET`.
4. **Meta (Phase 5 only):** webhook, OAuth redirect — see Meta app settings.
5. Optional **Cron:** `GET /api/cron/refresh-tokens` with `Authorization: Bearer <CRON_SECRET>`.

### 4. CI (GitHub Actions)

The workflow in `.github/workflows/ci.yml` runs **lint**, **TypeScript**, **Vitest**, and **production build** on every push/PR.

**Playwright deploy smoke** (`e2e/smoke.spec.ts`) runs **only if** the repository secret `CLERK_SECRET_KEY` is set (use your **Clerk development** `sk_test_...` key). Add these **Actions secrets** for the full Phase 4 gate:

| Secret | Purpose |
|--------|---------|
| `CLERK_SECRET_KEY` | Enables E2E smoke (required for step to run) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Must match your Clerk app (same as Vercel) |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional; defaults to placeholder if omitted |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional |

Fork PRs do **not** receive secrets — the E2E step is skipped; the rest of CI still passes.

### 5. Vercel Preview smoke (manual)

After a Preview deploy:

```bash
PLAYWRIGHT_BASE_URL=https://<your-preview>.vercel.app pnpm exec playwright test e2e/smoke.spec.ts --project=chromium
```

Use the same env expectations as production (Clerk + Supabase configured on Vercel for Preview).

### 6. Clerk + Supabase

- In **Clerk Dashboard**, configure the JWT template named for Supabase (`org_id` claim).
- In **Supabase**, configure the Clerk third-party auth / JWT verification per [Clerk’s Supabase integration](https://clerk.com/docs/integrations/databases/supabase).

---

## Phase 5 — Instagram (Meta) integration

### Meta Developer app

1. Create or use a [Meta app](https://developers.facebook.com/) (Facebook Login, Instagram, Messenger as needed).
2. Add **Valid OAuth redirect URIs:** `https://<your-domain>/api/instagram/callback` (and `http://localhost:3000/api/instagram/callback` for local dev).
3. Subscribe to **webhooks** (Page or Instagram product): callback URL `https://<your-domain>/api/webhooks/meta`, verify token = `META_WEBHOOK_VERIFY_TOKEN` (same value in app + env).
4. Set env vars (see `.env.example`): `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, optional `META_WEBHOOK_SECRET` (alias for signing), `AUTOMATION_RUN_SECRET` (internal `POST /api/automation/run`), optional Upstash for rate limits.

### Product flow

- **Settings → Connect Instagram** (`/app/dashboard/settings`) starts OAuth (`GET /api/instagram/callback` stores Page ID, Instagram Business user id, and Page access token via Graph API).
- **Webhooks** (`POST /api/webhooks/meta`): verifies `X-Hub-Signature-256`, stores `webhook_events`, resolves `organization_id` by `page_id` on `instagram_accounts`, then queues **active** automations via `lib/automation/runner.ts` (message rows + idempotency per delivery + automation).
- **Internal runner** (`POST /api/automation/run` with header `x-automation-secret: AUTOMATION_RUN_SECRET`): same execution path for cron/workers.
- **Cron** `GET /api/cron/refresh-tokens` (Bearer `CRON_SECRET`): placeholder token refresh audit; extend with Graph token exchange when you harden production.

### Compliance

Instagram messaging automation requires appropriate Meta app mode, permissions, and [Platform Terms](https://developers.facebook.com/terms/) compliance — document review status for your team before production DMs.

---

## CI (summary)

GitHub Actions runs lint, `tsc`, Vitest, and production build on each push/PR (see `.github/workflows/ci.yml`). Optional Playwright smoke requires Clerk secrets as above.
