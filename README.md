# VyapaarSetu Frontend

Kartikey's official VyapaarSetu website and personal agent portal.
English only. Suppliers are simulated and labelled until real factories
are onboarded; nothing commits without founder approval.

## Architecture decision

The backend repository (`vyapaarsetu-backend`) is the single source of
truth for auth, workspaces, money maths, negotiation, pooling,
approval and audit. This frontend contains no database and no second
auth system. Payload CMS from the original Figma Make build was removed
deliberately so two auth systems never run silently side by side.
Payload concepts map to backend concepts: Users -> backend users and
workspaces; Purchases -> backend intents, quotes and approvals;
Media -> static assets in `public/`.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
npm run typecheck
npm run build
```

`NEXT_PUBLIC_API_URL` points at the backend deployment. Auth uses the
backend HttpOnly session cookie with credentialed requests. For two
`*.vercel.app` projects the backend needs
`SESSION_COOKIE_SAMESITE=none` and this frontend origin in
`CORS_ORIGINS`; same-site subdomains (`www.` + `api.`) are preferred.

Routes: `/` website, `/dashboard` and `/app` portal, `/preview` and
`/app/preview` sample dashboard, `/login`, `/signup`.
