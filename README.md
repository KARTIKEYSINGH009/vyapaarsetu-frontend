# VyapaarSetu Frontend

The public website and signed-in agent portal for VyapaarSetu: an AI
procurement team for micro-founders. Six clay agents (Lead, Sourcing,
Negotiator, Pooling, Benchmark, Guard) pool small orders, check hidden
freight, and wait for founder approval before anything commits.

This repository contains **only the frontend**. All data, money maths,
auth, and agent logic live in the backend repository
(`vyapaarsetu-backend`). There is no database code and no secret here.

## Pages

| Route | What it is |
|---|---|
| `/` | Public website: how it works, the agents, pooling, safety, pricing |
| `/demo` | Labelled example demo (simulated suppliers) |
| `/signup`, `/login` | Create workspace / sign in |
| `/app` | Personal agent portal (signed-in) |
| `/settings/team` | Workspace members and invites |
| `/verify-email`, `/forgot-password`, `/reset-password` | Account recovery |

## Setup

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev                  # http://localhost:3000
```

## Environment

| Variable | Required | Meaning |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes in production | Backend origin, no trailing slash, e.g. `https://vyapaarsetu-backend.vercel.app`. If unset, API calls stay same-origin (`/api/...`), which only works while the old monolith serves both. |

## How it talks to the backend

Every API call goes through `src/lib/api.ts` (`apiFetch`), which prefixes
`NEXT_PUBLIC_API_URL` and sends `credentials: "include"` so the backend
session cookie travels. Endpoint paths are unchanged from the monolith:
`/api/auth/*`, `/api/workspaces/*`, `/api/quotes`, `/api/approval`,
`/api/negotiate`, `/api/intent`, `/api/pool/join`, `/api/approve`,
`/api/reject`, `/api/audit`, `/api/health`.

The frontend **never calculates prices**. It formats integer paise the
API returns (`src/lib/format.ts`) — landed cost, savings (example:
₹15.00 ceiling, ₹13.90 pooled, 1,000 jars, ₹1,100 saved), and pooling
maths are computed deterministically in the backend. Simulated supplier
data is labelled simulated in the UI, exactly as the API labels it.

## Auth cookies across origins (read before deploying)

The session cookie is set by the backend. Two deployment shapes work:

1. **Recommended — same site, subdomains.** Frontend on
   `www.<domain>` (or the apex) and backend on `api.<domain>`, with
   backend `SESSION_COOKIE_DOMAIN=.<domain>` and
   `SESSION_COOKIE_SAMESITE=lax`. Cookies behave exactly as in the
   monolith; no third-party-cookie blocking risk.
2. **Different sites** (e.g. two `*.vercel.app` projects — note
   `vercel.app` is a public suffix, so two projects there are
   cross-site, not subdomains of each other). Backend must set
   `SESSION_COOKIE_SAMESITE=none` (HTTPS required) and allowlist this
   frontend's origin in `CORS_ORIGINS`. This works today, but browsers
   increasingly restrict cross-site cookies, so treat it as interim
   until a custom domain allows option 1.

Because the cookie lives on the backend origin, frontend middleware
cannot see it in cross-origin mode; the portal page itself checks
`GET /api/auth/me` and redirects to `/login?next=/app` on 401.

## Deploy

Deploy as a standard Next.js app (Vercel project 1 of 2). Set
`NEXT_PUBLIC_API_URL` to the backend deployment origin, then add this
frontend's origin to the backend's `CORS_ORIGINS` if it is not already
allowlisted (vyapaarsetu-ai.vercel.app and aliases are by default).
