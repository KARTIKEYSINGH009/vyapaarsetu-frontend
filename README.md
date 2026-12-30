# VyapaarSetu Frontend

UI sync and binary assets for VyapaarSetu. The full merged app that
runs live, and the repo link to submit, is `vyapaarsetu-backend`.
This repo mirrors Kartikey exact UI, agent-flow, and judge-demo
surfaces plus `public/` mascot and original film assets, so Dhyey and
Khushi can fork and PR UI/demo fixes. Backend logic, money maths,
auth, and Neon live in the backend repo; do not duplicate them here.

**Tell your business story once. Six specialist AI workers run the rest.**

VyapaarSetu is a business owner's personal AI agent. The owner tells it
about the business once, in their own language, and a team of six
specialists works on their behalf: **Lead** runs the team, **Sourcing**
finds suppliers, **Negotiator** drafts counters, **Pooling** joins
buyers for bulk prices, **Guard** blocks hidden charges and unsafe
commitments, and **Benchmark** checks prices. The owner only approves,
in simple words. Nothing commits, sends, or spends without that approval.

Built for **GHCI 27** (AnitaB.org India) by **TEAM SON** - Dhyey Patel
(lead), Kartikey Singh, Khushi Purwar - under the theme
**Human-Centered AI: Solving for Scale, Solving for All**. The first
owner we design for is a rural woman running a micro-business, so she
never has to rely on a broker, a relative, or an English form to run
her own business. Beyond the hackathon, the aim is a global AI agent
platform that does automated work itself, starting with vyapaar.

## Live

| Surface | Link |
|---|---|
| Website (Kartikey's exact UI) | https://vyapaarsetu-ai.vercel.app |
| Judge demo (read-only, no login) | https://vyapaarsetu-ai.vercel.app/judge-demo |
| Personal agent (sign-in) | https://vyapaarsetu-ai.vercel.app/agent-flow |
| Frontend / UI + assets repo | https://github.com/KARTIKEYSINGH009/vyapaarsetu-frontend |
| Full merged app (submit that link) | https://github.com/KARTIKEYSINGH009/vyapaarsetu-backend |

## Honest state

- Suppliers, pooling, purchase orders, and stock in the demo are
  **simulated and labelled simulated** everywhere. No real supplier is
  contacted, no payment moves.
- Money is **deterministic integer-paise code**, never LLM arithmetic.
  Specialists are deterministic today and LLM-ready; extraction and
  negotiation use a scripted fallback until an LLM key is added.
- Canonical demo numbers, everywhere, no exceptions: 1,000 food-grade
  jars, ceiling **₹15.00**, Shree Packaging **₹15.40 blocked** by
  Guard (claimed ₹14.45, hidden freight), JarWala **₹14.60** solo,
  PackPro **₹13.90** pooled, pool **5 founders / 5,000 units**,
  saving **₹1,100**. Never ₹2,300. (Rupee sign used in product UI.)
- No email provider yet: verification/reset emails do not send and team
  invites are blocked. The mailer stub honestly reports `sent: false`.

## Architecture

One Next.js 16 + TypeScript app. Kartikey's exact UI lives in
`src/app/(frontend)`; the backend API is `src/app/api`; domain logic
(money engine, guard, negotiation, pooling, approval gate, audit,
agent flow) is `src/lib`; Neon Postgres via Drizzle is `src/db`, with
idempotent auto-init and seed on first API call. Auth is one system:
HttpOnly session cookie, workspaces, RBAC, tenant-scoped queries,
rate limits, hash-chained audit log.

The zip UI's Payload backend ran on Figma Cloud and cannot run on
Vercel; its collections are mapped to this backend. See
`docs/BACKEND-MAPPING.md`.

Binary assets (mascot webp images and Kartikey's original film) live in
the `vyapaarsetu-frontend` repository `public/` folder; the film route
streams the original file from there. Mascots are also deployed
same-origin.

## Local setup

Requires Node **>= 22.18**.

```bash
npm install
cp .env.example .env.local   # fill your own values, never commit them
npm run dev                  # http://localhost:3000
```

Environment variables (names only; values stay in `.env.local` / Vercel):

| Variable | Required | Meaning |
|---|---|---|
| `DATABASE_URL` | Yes | Neon Postgres pooled connection string |
| `SESSION_SECRET` | Yes | Long random session signing secret |
| `APP_URL` | Yes | App origin, e.g. `https://vyapaarsetu-ai.vercel.app` |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public site origin |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | No | Live LLM extraction/negotiation; deterministic fallback without |
| `CORS_ORIGINS`, `SESSION_COOKIE_SAMESITE`, `SESSION_COOKIE_DOMAIN` | No | Cross-origin split-deployment tuning |

## Checks

```bash
npm test          # unit tests, real modules, zero extra dependencies
npm run typecheck
npm run build
```

All three must pass before a pull request is ready for review.

## Routes

`/` website - `/judge-demo` read-only tour - `/agent-flow` personal
agent - `/dashboard`, `/app` portal - `/preview` sample dashboard -
`/login`, `/signup` - `/api/*` backend.

## Contributing

Dhyey and Khushi: fork, branch, fix, pull request. Full workflow,
locked rules, and your areas (UI + demo) are in
[CONTRIBUTING.md](CONTRIBUTING.md). **Do not touch the landing page
exact UI or Kartikey's original film without Kartikey's explicit
approval.**
