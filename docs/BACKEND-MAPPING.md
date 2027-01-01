# Backend map

One Next.js app, one auth system, one Neon Postgres database. There is no
Payload or Figma Cloud runtime in this repo.

| Area | Where | Notes |
| --- | --- | --- |
| Landing, onboarding, workspace UI | `src/app/(frontend)` | Kartikey's UI; judge demo saves nothing |
| Auth, workspaces, RBAC | `src/app/api/auth`, `src/app/api/workspaces`, `src/lib/auth.ts`, `src/lib/rbac.ts` | HttpOnly session cookie, tenant-scoped queries |
| Agent runs, approvals, audit | `src/app/api/agent/*`, `src/lib/agent-flow.ts` | Deterministic money and guard; approval before commitment |
| Business Bridge matching | `src/app/api/bridge/*`, `src/lib/bridge-*.ts` | Needs and offers both sides; seeded catalog labelled simulated |
| Background jobs | `src/app/api/jobs/run`, `background_jobs` table | Idempotent, bounded backoff, synchronous today |
| Legacy simulated procurement | `src/app/api/{approval,audit,quotes,negotiate}` reads; mutations return `410 LEGACY_RETIRED` | Guarded, no-store; new work uses bridge and agent approvals |
| Database | `src/db`, `drizzle/` | Drizzle schema plus idempotent auto-init and seed |
| Film | `src/app/vyapaarsetu.mp4/route.ts` | Kartikey's original 36-second film, hash-verified |

Honest limits: suppliers and matches are simulated until real owners join,
no email provider is connected, negotiation uses a scripted fallback until
an LLM key is added, and payments are human-only.
