# VyapaarSetu production runbook

## Release gate

Run `npm run check`. It verifies every production binary against
`assets.manifest.json`, runs tests and typecheck, then builds. Deploy only to
the existing Vercel project `vyapaarsetu`; verify `/`, `/privacy`, `/terms`,
`/contact`, `/forgot-password`, `/api/health`, `/body0.webp` and
`/voyage.webp`, then reassign and verify the production aliases.

GitHub snapshot pushes are text-only. Required binaries are therefore stored
as 60,000-character base64 parts beside their target paths and decoded during
build. Run `npm run assets:encode` after intentionally replacing an asset;
never edit a part by hand.

## Health and monitoring

`GET /api/health` returns database status, latency and boolean readiness for
Obscura, Whisper, email send/read, WhatsApp owner-send and LLM. It never
returns credential values. Alert on non-200 health, repeated 5xx runtime
errors, database latency, failed match jobs and provider send failures.
Review Vercel runtime logs/errors and Neon metrics after every deployment.
Structured application logs redact passwords, tokens, cookies, database URLs
and API keys; do not add business message bodies to logs.

## Database and backups

Production data is in Neon Postgres. Before schema or data changes:

1. Create a Neon branch or restore point and record its timestamp.
2. Confirm the deployment and commit being replaced.
3. Apply only additive, idempotent DDL through `src/db/init.ts`.
4. Verify health, sign-in, profile save, listing creation and match readback.
5. Keep the restore point until the release has passed smoke checks.

Test restoration into a separate Neon branch regularly. A backup that has
never been restored is not a verified backup. Never run generated SQL from
an external model directly against production.

## Provider readiness

- Obscura: self-host the Apache-2.0 browser outside Vercel behind TLS; set
  `OBSCURA_CDP_URL` and `OBSCURA_CDP_TOKEN`. Research remains read-only and
  approval-gated.
- Voice: TinyASR/browser dictation first. Whisper fallback needs
  `OPENAI_API_KEY` or a self-hosted `WHISPER_API_URL`.
- Email send: Brevo with verified `MAIL_FROM`, or Gmail OAuth. Email read and
  sync require Gmail OAuth with readonly and send scopes.
- WhatsApp: no Business number is required for the current draft plus
  `wa.me` owner-send flow. Automated sending requires a WhatsApp Business
  Platform number, templates and webhook review.
- LLM: deterministic fallback remains labelled until a Gemini or OpenAI key
  is configured and evaluated.

## Security operations

Mutating APIs require same-origin checks, authentication or a public rate
limit, bounded JSON and workspace scoping. Legacy procurement routes remain
authenticated, rate-limited and private/no-store; remove them only after
confirming no client or judge flow depends on them. Rotate session, cron,
provider and Obscura secrets after suspected exposure. Review audit logs for
login, invite, approval, email-send and browser-research events.

## Incident response

1. Check `/api/health`, Vercel deployment status and runtime errors.
2. If the release caused the incident, roll aliases back to the last verified
   deployment before debugging in production.
3. Preserve request IDs and timestamps; do not copy secrets or customer
   message bodies into incident notes.
4. For database damage, stop writes, restore into a branch, compare counts,
   then promote only with owner approval.
5. Record cause, affected workspaces, recovery time and preventive test.

## Known external blockers

Production accounts or decisions are still required for Obscura hosting,
Whisper, Brevo/Gmail, an LLM key, a monitored support inbox, legal review,
supplier verification, payments/refunds and WhatsApp Business automation.
The product must keep those states labelled until each is actually connected
and smoke-tested.
