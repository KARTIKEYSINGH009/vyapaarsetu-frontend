# VyapaarSetu — the Business Bridge


> Frontend: exact Figma Make v11 UI from `vyapaarsetu-figma-make-updated-v11.zip` (SHA-256 `a168603e0ae9bad3949e5c13b80ce7f50f09df994275aa8589a7993d57fcf9d1`), kept in `figma-ui/` and built by `npm run build:figma`. Only data wiring, Browser/Services sections in Figma style, and Kartikey's original film at `/film.mp4` differ. Backend/auth/bridge/TinyASR stay underneath.

**Tell your business story once. Six specialist AI workers run the rest.**

VyapaarSetu means **Business Bridge**: it sits between both sides of a market, connecting supply with demand and helping owners find potential customers and suppliers. It is also a personal AI agent for **any** business owner, doing almost all the business work with owner approval, especially
anyone without connections, business knowledge, or people to do the work.
The owner tells it about the business once, in their own words or voice,
and six specialists work on their behalf: **Kito** runs the team,
**Echo** finds people and opportunities, **Pico** drafts and
follows up, **Moss** connects supply and demand at scale, **Aster**
blocks hidden charges and unsafe commitments, and **Tally** checks
prices and margins. Its core connects **any supply with any demand**;
the pickle-and-jars case is one labelled example, never a default. The
owner only approves, in simple words. Nothing commits, sends, or spends
without that approval. Unknown business facts are asked, never invented.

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
| This repo (full merged app, submit this link) | https://github.com/KARTIKEYSINGH009/vyapaarsetu-backend |

## Honest state

- Suppliers, pooling, purchase orders, and stock in the demo are
  **simulated and labelled simulated** everywhere. No real supplier is
  contacted, no payment moves.
- Bridge matches use a **seeded/simulated multi-trade catalog** (tailor,
  kirana, service, saree, marketplace, repair, tuition) stored in
  `listings_needs` / `listings_offers`, with persisted `bridge_matches`
  and `background_jobs` in Neon. Hard filters (opposite side, category,
  place/remote, unit, quantity, stated price), then a weighted score with
  reasons, one row readable from both supplier and customer sides.
  Authenticated `/api/bridge/listings` and `/api/bridge/match` create and
  match workspace listings; match jobs are idempotent with bounded
  backoff and run synchronously today (no external worker is claimed).
  Quotes come only from stated seeded listings or the canonical jars
  example; unseeded trades get an honest no-quote state, never
  ratio-cloned partners or prices. Draft-only introductions; live matches
  begin when real owners join.
- TinyASR on-device voice packs: English, Hindi, Marathi, Gujarati,
  Tamil, Telugu and Bengali, lazy-downloaded from Kartikey's fork and
  cached for offline use. Interface copy is English/Hindi; full interface
  translation for every voice language is not claimed.
- Money is **deterministic integer-paise code**, never LLM arithmetic.
  Specialists are deterministic today and LLM-ready; extraction and
  negotiation use a scripted fallback until an LLM key is added.
- Canonical labelled-example numbers, everywhere they appear: 1,000 food-grade
  jars, ceiling **₹15.00**, Shree Packaging **₹15.40 blocked** by
  Aster (claimed ₹14.45, hidden freight), JarWala **₹14.60** solo,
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

See `docs/BACKEND-MAPPING.md` for the backend map and
`docs/RELEASE-CHECKS.md` before any release.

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
agent - `/dashboard`, `/app` portal - `/preview` redirects to
`/judge-demo` - `/login`, `/signup` - `/api/*` backend.

## Contributing

Dhyey and Khushi: fork, branch, fix, pull request. Full workflow,
locked rules, and your areas (UI + demo) are in
[CONTRIBUTING.md](CONTRIBUTING.md). **Do not touch the landing page
exact UI or Kartikey's original film without Kartikey's explicit
approval.**

## Team contributions

TEAM SON: Dhyey Patel (lead), Kartikey Singh, Khushi Purwar. Specialist
task routing, bounded chat-history validation, and the release-check
discipline in `docs/RELEASE-CHECKS.md` were adapted from Dhyey's
VyapaarSetu repository (github.com/DhyeyPatel007/vyapaarsetu) and
generalised from procurement-only to any business. The chat-first
workspace dashboard is shared by the signed-in dashboard and the judge
demo; judge mode saves nothing.


Agent names and cute avatar assets (Echo, Pico, Kito, Moss, Aster and Tally) come from Dhyey Patel's VyapaarSetu repo / vyapaarsetu-five, credited to the TEAM SON design work.


VyapaarSetu means Business Bridge: it sits between both sides of a market, connecting supply with demand and helping owners find potential customers and suppliers. It is also the owner's personal AI agent, doing almost all business work with owner approval, for any business: a service provider finding clients, a tailor finding fabric and customers, a kirana finding stock and buyers, a marketplace finding both sides.
