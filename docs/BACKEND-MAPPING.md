# Zip backend mapping (single project, one auth system)
The zip Payload config uses buildFigmaConfig from @payloadcms/figma: Figma Cloud
provides database, auth, storage and platform secrets. That runtime cannot run
on Vercel. Collections are therefore mapped to the VyapaarSetu backend in this
same app: Users -> users + workspaces + members (RBAC), Purchases -> intents,
quotes, approvals, orders (deterministic paise money engine, guard, audit),
Media/Folders/Tags -> static public assets, Admins -> workspace owner role.
Zip /workspace actions (signup/login/logout/buy/decide) are served by
src/app/(frontend)/request.ts against /api/auth/*, /api/intent, /api/approve,
/api/reject. One auth system only: backend session cookie.
