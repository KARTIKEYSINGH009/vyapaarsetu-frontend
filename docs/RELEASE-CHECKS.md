# VyapaarSetu release checks

Adapted from TEAM SON teammate Dhyey Patel's release checklist
(github.com/DhyeyPatel007/vyapaarsetu, RELEASE.md), generalised to the
any-business product. An approval records intent only. Simulated
suppliers, matches and orders stay labelled; never route real money
through a demo checkout.

## Before any submission or release

- Run `npm test`, `npm run typecheck` and `npm run build`. All three pass.
- Click every public route fresh: `/`, `/login`, `/signup`, `/judge-demo`,
  `/agent-flow`, `/dashboard` signed out (redirects to login), `/preview`
  (redirects to judge demo), and an unknown route (themed 404).
- Judge onboarding with unlike businesses: a service selling AI agents, a
  demand-pooling marketplace, a tailor, a kirana, a saree seller, tuition,
  repair, a creator. No jars, quantity or ceiling may appear unless the
  entered business states them. Meera the tailor appears only via the explicit
  example button.
- Canonical labelled example only: 1,000 jars, ceiling ₹15.00, Shree
  ₹15.40 blocked, PackPro ₹13.90 pooled, saving exactly ₹1,100.
- Dashboard: chat-first workspace identical signed-in and judge (judge
  saves nothing), approvals need the owner's yes, TinyASR voice states
  honest, no duplicate headers, mobile sidebar collapses.
- Landing design and Kartikey's original 36-second film untouched;
  verify the live film hash after deploy.
- Two test accounts: separate requests, chats and records; logout and
  re-login; stale edits and interrupted saves recover cleanly.

## Launch blockers (honest)

Live supplier/customer onboarding and matching, email sending, WhatsApp
sending, payments, refunds, account recovery/deletion depth, supplier
verification, retention/privacy/commercial terms with legal review,
monitoring with sensitive-data redaction, backups, and independent
security, accessibility, concurrency and load reviews.
