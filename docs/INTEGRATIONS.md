# VyapaarSetu integrations

## Obscura agent browser

Obscura is the Apache-2.0 open-source headless browser from
`h4ckf0r0day/obscura`. It exposes Chrome DevTools Protocol and must be hosted
outside Vercel functions, for example on a small VPS or container host:

```bash
export OBSCURA_CDP_TOKEN='<long-random-token>'
docker run -d --name obscura -p 127.0.0.1:9222:9222 \
  -e OBSCURA_CDP_TOKEN h4ckf0r0day/obscura
```

Put a TLS reverse proxy in front of the CDP endpoint, keep the token secret,
then set in Vercel:

```text
OBSCURA_CDP_URL=wss://browser.your-domain.example/devtools/browser
OBSCURA_CDP_TOKEN=<same-token>
```

VyapaarSetu only runs read-only research after owner approval, blocks private
and credential URLs, and saves title, final URL, extracted text, links and
screenshot evidence in `integration_browser_jobs`. It does not log in, submit
forms, send messages or spend money.

## Voice: TinyASR first, Whisper fallback

On-device TinyASR/browser dictation is used first. Whisper is only a fallback
for a recording the owner approves sending.

Hosted Whisper:

```text
OPENAI_API_KEY=<key>
WHISPER_MODEL=whisper-1
```

Self-hosted OpenAI-compatible Whisper endpoint:

```text
WHISPER_API_URL=https://whisper.your-domain.example/v1/audio/transcriptions
WHISPER_API_KEY=<optional-token>
WHISPER_MODEL=<model-name>
```

## Email draft, send and read

Drafts are saved in `integration_email_drafts` and cannot send until the owner
approves that exact draft.

Sending with Brevo:

```text
BREVO_API_KEY=<key>
MAIL_FROM=hello@your-verified-domain.example
MAIL_FROM_NAME=VyapaarSetu
```

Brevo transactional email sends; it does not read a normal inbox. Reading and
syncing email uses Gmail OAuth with `gmail.readonly` plus `gmail.send` scopes:

```text
GOOGLE_CLIENT_ID=<oauth-client-id>
GOOGLE_CLIENT_SECRET=<oauth-client-secret>
GMAIL_REFRESH_TOKEN=<refresh-token-for-business-mailbox>
```

Synced messages are stored per workspace in `integration_email_messages`.
Secrets belong only in deployment environment variables, never in Git.

## WhatsApp without a Business number

No fake WhatsApp API sending is used. Pico saves a draft in
`integration_message_drafts` and returns:

- `https://wa.me/<number>?text=<draft>` for the owner to tap and send from
  their own WhatsApp number;
- a Telegram share link;
- a mailto fallback;
- copyable draft text.

A WhatsApp Business Platform number is only needed later for automated API
sending, templates and inbound webhooks.
