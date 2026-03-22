# DM SaaS Automation (The Curator)

Multi-tenant Instagram automation SaaS: **Next.js 16**, **Clerk** (orgs), **Supabase** (RLS), **React Flow** builder, **Meta** webhooks & OAuth.

## Implementation status — all phases complete

| Phase | Scope | In this repo |
| ----- | ----- | ------------- |
| **1** | Auth, Supabase + RLS, Clerk webhooks, tenant helpers, Vitest + Playwright smoke | Middleware, `lib/supabase/jwt.ts`, migrations, `/api/webhooks/clerk`, `tests/*`, `e2e/phase1.spec.ts` |
| **2** | Dashboard shell, home, automations list + workspace, mobile nav, Phase 2 E2E | `components/dashboard/app-shell.tsx`, automations page, `/app/new-workspace`, `e2e/phase2.spec.ts` |
| **3** | Flow builder persistence, contacts & analytics, undo/redo, RPC `save_automation_flow`, Phase 3 E2E | `lib/flow-schema.ts`, `components/automation-builder/*`, `e2e/phase3.spec.ts` |
| **4** | Vercel + Git + CI, deploy smoke, env docs | `.github/workflows/ci.yml`, `e2e/smoke.spec.ts`, [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| **5** | Meta OAuth, webhooks → runner, Instagram settings UI | `/api/instagram/*`, `/api/webhooks/meta`, `lib/automation/runner.ts`, `/app/dashboard/settings` |

**Operational follow-ups (outside code):** Meta app review / permissions for production DMs, real Graph API send from runner, and monitoring — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Development

```bash
pnpm install
cp .env.example .env.local
# Fill Clerk + Supabase keys, then:
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Troubleshooting: `Publishable key not valid` (Clerk)

Clerk needs real **Development** keys in **`.env.local`** (same folder as `package.json`):

1. [Clerk Dashboard](https://dashboard.clerk.com) → your app → **Configure** → **API Keys**.
2. Copy **Publishable key** (`pk_test_…`) → `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`.
3. Copy **Secret key** (`sk_test_…`) → `CLERK_SECRET_KEY`.
4. Save the file and **restart** the dev server (`Ctrl+C`, then `pnpm dev`).
5. If the error persists on **Next 16 + Turbopack**, set `NEXT_PUBLIC_CLERK_KEYLESS_DISABLED=true` in `.env.local` (see `.env.example`) so Clerk uses your Dashboard keys instead of dev “keyless” mode.
6. If `.env.local` is correct but Clerk still rejects the key: **Next.js does not override an existing `NEXT_PUBLIC_*` in your shell or Windows user/system environment.** Remove that variable (e.g. in PowerShell: `Remove-Item Env:NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`) or delete it under *System Properties → Environment Variables*, then restart the terminal and `pnpm dev`.

Do not use placeholder values. Do not swap publishable and secret. Avoid wrapping keys in quotes unless your key contains spaces.

## Scripts

| Script        | Description        |
| ------------- | ------------------ |
| `pnpm dev`    | Next.js dev server |
| `pnpm build`  | Production build   |
| `pnpm lint`   | ESLint             |
| `pnpm typecheck` | `tsc --noEmit`  |
| `pnpm test`   | Vitest unit tests (`tests/**/*.test.ts`)  |
| `pnpm test:ci` | Local CI mirror: lint → typecheck → Vitest → production build |
| `pnpm test:e2e` | Full Playwright — `.env.local` with real Clerk `pk_test_` / `sk_test_` keys; optional `E2E_*` for signed-in tests. `PLAYWRIGHT_NO_SERVER=1` if dev server already running. |
| `pnpm test:e2e:smoke` | Deploy smoke (`e2e/smoke.spec.ts`); optional `PLAYWRIGHT_BASE_URL` for Vercel Preview. |

### Automated testing

- **Vitest:** `pnpm test` — RLS SQL, tenant helpers, Meta HMAC + parse, flow schema, automation run metadata.
- **Playwright:** `e2e/*.spec.ts` — smoke, phase flows (need Clerk dev keys for signed-in tests).
- **CI:** `.github/workflows/ci.yml` — lint, `tsc`, Vitest, `next build`; optional Chromium smoke when `CLERK_SECRET_KEY` is a repo secret.

## Deployment & env

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [.env.example](.env.example).

## Database

SQL migrations live in `supabase/migrations/`. Apply them to your Supabase project before production use.
