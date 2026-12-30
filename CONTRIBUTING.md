# Contributing to VyapaarSetu

For TEAM SON: Dhyey Patel (lead, submission + demo), Kartikey Singh
(core), Khushi Purwar (UI + demo). Kartikey will tell you what needs
fixing; this is how to fix it so it can be merged safely.

## Workflow: fork, branch, PR

1. Fork the repo you are changing:
   - Full app / backend: https://github.com/KARTIKEYSINGH009/vyapaarsetu-backend
   - UI sync + assets: https://github.com/KARTIKEYSINGH009/vyapaarsetu-frontend
2. Clone your fork, create a branch: `git checkout -b fix/short-name`
   (or `feat/`, `ui/`, `demo/`).
3. Make one focused change per branch. Small PRs merge fast.
4. Run all checks and paste results in the PR:
   `npm test && npm run typecheck && npm run build`
5. Open a pull request against `main`, fill the PR template, add
   before/after screenshots for any visible change (desktop + 360px
   mobile).
6. Kartikey reviews and merges. Do not push directly to `main`.

## Locked rules - a PR that breaks these will not merge

- **Landing page is Kartikey's exact UI. Do not touch it, and do not
  touch Kartikey's original demo film, without Kartikey's explicit
  approval for that specific change.** UI work belongs in
  `/agent-flow`, `/judge-demo`, dashboard, and demo surfaces.
- Canonical numbers only: 1,000 jars, ceiling ₹15.00, Shree Packaging
  ₹15.40 blocked, JarWala ₹14.60 solo, PackPro ₹13.90 pooled, pool
  5 founders / 5,000 units, saving **₹1,100**. Never ₹2,300.
- Simulated parts stay labelled simulated: suppliers, pooling, PO,
  stock. Never claim live suppliers, live LLM specialists, RLS, or
  production readiness that is not true today.
- Money maths is deterministic code in `src/lib`. UI displays engine
  numbers, never calculates its own.
- Approval before commitment: no order, message send, or payment
  without owner approval. Negotiator drafts only, never auto-sends.
- One language at a time in agent surfaces. Hindi in clean Devanagari
  (Noto Sans Devanagari), never English italic serif. Desktop spreads
  left-aligned editorial, no empty side space, no centre-stacked
  everything, big animated agents with names and jobs visible.
- No secrets in code, PRs, screenshots, or issues. Env names only.
  `.env.local` is never committed.
- No new paid libraries or services. Free/open-source only, licence
  checked.

## Areas

- **Dhyey + Khushi (UI + demo):** `/agent-flow` and `/judge-demo`
  polish, animations, mobile fit, spelling/spacing, demo script and
  recording, slides design, phone testing, bug list.
- **Kartikey (core):** money engine, guard, pooling, agent logic,
  auth, Neon, deployment, submission repo link.
- Touching the other area is fine in a PR, but say so in the PR
  description so review focuses there.

## Demo honesty

Judge demo is read-only: no approval, PO, or sending there. The real
confirm -> run -> Suno -> approve -> audit flow is authenticated
`/agent-flow`. Keep that split in script, slides, and UI copy.
