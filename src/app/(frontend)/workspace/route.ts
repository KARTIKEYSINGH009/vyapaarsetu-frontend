import crypto from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb, listingsNeeds, listingsOffers, purchases } from "@/db";
import { enqueueAndRunMatch } from "@/lib/bridge-service";
import { assertSameOrigin, safeReadJson } from "@/lib/request-security";
import { hasPermission, type Permission } from "@/lib/rbac";
import { ensureInitialised } from "@/db/init";
import { normalize } from "@/lib/business";
import { lookup, validate } from "@/lib/postal";
import { transition, type Order } from "@/lib/procurement";
import { parseThreads } from "@/lib/chat-state";
import { sessionFromCookies } from "@/lib/app-auth";
import { loadZipState, saveZipState } from "@/lib/zip-state";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { checkRateLimit } from "@/lib/rate-limit";
import { draftEmail, integrationStatus, readGmailInbox, runObscuraResearch, sendEmail, toolsFromStatus, transcribeWithWhisper, validatePublicHttpsUrl, whatsappDraftLinks } from "@/lib/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });

async function publishProfileListings(
  workspaceId: string,
  userId: string,
  details: Record<string, string>,
) {
  const keywords = (value: string) =>
    [...new Set(value.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].slice(0, 16);
  const common = {
    workspaceId,
    userId,
    ownerName: details.business || details.name,
    category: "business",
    quantity: null,
    minQuantity: null,
    unit: "unit",
    unitPaise: null,
    location: [details.district, details.state].filter(Boolean).join(", "),
    remote: false,
    language: "en",
    status: "open",
    simulated: false,
    sourceLabel: "profile",
    updatedAt: new Date(),
  };
  const supply = {
    ...common,
    id: `offer-profile-${workspaceId}`,
    title: details.product.slice(0, 180),
    description: `Serves ${details.customer}. Target: ${details.target}`.slice(0, 600),
    keywords: keywords(`${details.product} ${details.customer}`),
  };
  const demand = {
    ...common,
    id: `need-profile-${workspaceId}`,
    title: details.inputs.slice(0, 180),
    description: `Priority: ${details.priority}. Target: ${details.target}`.slice(0, 600),
    keywords: keywords(details.inputs),
  };
  const db = getDb();
  await db.insert(listingsOffers).values(supply).onConflictDoUpdate({
    target: listingsOffers.id,
    set: supply,
  });
  await db.insert(listingsNeeds).values(demand).onConflictDoUpdate({
    target: listingsNeeds.id,
    set: demand,
  });
  const [supplyMatches, demandMatches] = await Promise.all([
    enqueueAndRunMatch(workspaceId, supply.id),
    enqueueAndRunMatch(workspaceId, demand.id),
  ]);
  return {
    supplyListingId: supply.id,
    demandListingId: demand.id,
    matchCount: supplyMatches.matches.length + demandMatches.matches.length,
    simulated: false,
  };
}

export async function GET(req: Request) {
  const term = new URL(req.url).searchParams.get("places");
  if (term !== null)
    return Response.json(lookup(term), { headers: { "Cache-Control": "private, max-age=300" } });
  return Response.json(
    { active: !!(await sessionFromCookies()), google: false },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

async function authAction(req: Request, action: string, data: Record<string, unknown>) {
  const origin = new URL(req.url).origin;
  const body = action === "signup"
    ? { fullName: data.name, email: data.email, password: data.password, businessName: data.name, termsAccepted: data.terms === "on" || data.termsAccepted === true }
    : action === "login" ? { email: data.email, password: data.password } : {};
  const handler = action === "signup" ? register : action === "login" ? login : logout;
  const res = await handler(new Request(`${origin}/api/auth/${action}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
      cookie: req.headers.get("cookie") || "",
      "x-forwarded-for": req.headers.get("x-forwarded-for") || "",
      "x-real-ip": req.headers.get("x-real-ip") || "",
      "user-agent": req.headers.get("user-agent") || "",
    },
    body: JSON.stringify(body),
  }));
  if (!res.ok) return fail(action === "signup"
    ? "Could not create this account. If already registered, sign in."
    : action === "login" ? "Check your email and password or try again later." : "Could not sign out.");
  const out = Response.json({ ok: true });
  for (const c of res.headers.getSetCookie?.() ?? []) out.headers.append("set-cookie", c);
  return out;
}

export async function POST(req: Request) {
  if (req.headers.get("x-workspace") !== "1" || req.headers.get("sec-fetch-site") === "cross-site")
    return fail("Invalid request", 403);
  try {
    assertSameOrigin(req);
  } catch {
    return fail("Invalid request", 403);
  }
  const data = await safeReadJson<Record<string, unknown>>(req, 2 * 1024 * 1024).catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) return fail("Invalid form");
  const { action, password, quantity, paise, id } = data as Record<string, any>;
  const text = (s: unknown) => (typeof s === "string" ? s.trim() : "");
  const email = text(data.email).toLowerCase(), name = text(data.name), product = text(data.product);
  try {
    await ensureInitialised();
    if (action === "signup" || action === "login") {
      if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254 ||
          typeof password !== "string" || password.length < 8 || password.length > 128)
        return fail("Use a valid email and a password of 8–128 characters.");
      if (action === "signup" && (!name || name.length > 50)) return fail("Enter a name up to 50 characters.");
      return authAction(req, action, data);
    }
    if (action === "logout") return authAction(req, action, data);
    const ctx = await sessionFromCookies();
    if (!ctx) return fail("Sign in again to continue.", 401);
    const ws = ctx.activeWorkspace.id, uid = ctx.user.id;
    const allowedActions = new Set(["profile", "remember", "service", "buy", "quote", "decide", "track"]);
    const actionName = typeof action === "string" && allowedActions.has(action) ? action : "unknown";
    if (actionName === "unknown") return fail("Unknown action");
    const permissionByAction: Record<string, Permission> = {
      profile: "workspace:update",
      remember: "workspace:update",
      service: "rfq:write",
      buy: "rfq:write",
      quote: "rfq:write",
      decide: "order:approve",
      track: "rfq:write",
    };
    if (!hasPermission(ctx.activeWorkspace.role, permissionByAction[actionName]))
      return fail("Your workspace role cannot perform this action.", 403);
    const mutationLimit = await checkRateLimit({
      bucketKey: `workspace:${ws}:${actionName}`,
      limit: actionName === "remember" ? 240 : 120,
      windowSeconds: 3600,
    });
    if (!mutationLimit.allowed) return fail("Too many workspace changes. Try again later.", 429);
    const state = await loadZipState(ws);
    if (action === "profile") {
      const details = normalize(data.details), errors = validate(details);
      if (Object.keys(errors).length) return Response.json({ errors, error: "Correct the highlighted fields." }, { status: 422 });
      if (data.confirm !== true) return fail("Confirm your information before saving.");
      await saveZipState(ws, uid, { zipProfile: details });
      const listings = data.publishListings === true
        ? await publishProfileListings(ws, uid, details)
        : null;
      return Response.json(
        { ok: true, listings },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (!state.profile && action !== "service")
      return fail("Complete your business profile first.", 403);
    if (action === "remember") {
      const threads = parseThreads(data.threads), preferences = data.preferences;
      if (typeof preferences !== "string" || preferences.length > 1000) return fail("Invalid preferences.");
      if (!threads) return fail("History is too large to save.");
      if ((state.revision ?? null) !== data.revision) return fail("History changed in another window. Refresh before saving.", 409);
      const revision = new Date().toISOString();
      await saveZipState(ws, uid, { zipThreads: threads, zipPreferences: preferences, zipRevision: revision });
      return Response.json({ revision });
    }
    if (action === "service") {
      const tool = text(data.tool);
      if (!["status", "browser", "voice", "emailDraft", "email", "emailSend", "emailSync", "emailRead", "whatsappDraft", "whatsapp"].includes(tool))
        return fail("Unknown service tool.");
      if (tool === "status")
        return Response.json({ userId: uid, tools: toolsFromStatus(), services: integrationStatus() });
      const limit = await checkRateLimit({ bucketKey: `integration:${ws}:${tool}`, limit: 30, windowSeconds: 3600 });
      if (!limit.allowed) return fail("Service limit reached for this hour.", 429);
      const db = getDb();
      try {
        if (tool === "browser") {
          if (data.confirm !== true) return fail("Approve this read-only browser research first.");
          const url = validatePublicHttpsUrl(text(data.url)).toString();
          const task = text(data.task) || "Research this page and save evidence.";
          const jobId = `browser-${crypto.randomUUID()}`;
          await db.execute(sql`insert into integration_browser_jobs (id, workspace_id, user_id, task, requested_url, status, approved_at) values (${jobId}, ${ws}, ${uid}, ${task.slice(0,1000)}, ${url}, 'running', now())`);
          try {
            const evidence = await runObscuraResearch({ url, task });
            const stored = { ...evidence, screenshot: evidence.screenshot ? "captured" : null };
            await db.execute(sql`update integration_browser_jobs set final_url=${evidence.finalUrl}, title=${evidence.title}, evidence=${JSON.stringify(stored)}::jsonb, status='evidence_ready', updated_at=now() where id=${jobId} and workspace_id=${ws}`);
            return Response.json({ ok: true, jobId, status: "evidence_ready", evidence, text: `${evidence.title || evidence.finalUrl}\n${evidence.text.slice(0,2000)}` });
          } catch (e) {
            const message = e instanceof Error ? e.message : "Obscura research failed.";
            await db.execute(sql`update integration_browser_jobs set status='not_connected_or_failed', evidence=${JSON.stringify({ error: message })}::jsonb, updated_at=now() where id=${jobId} and workspace_id=${ws}`);
            return fail(message, 503);
          }
        }
        if (tool === "voice") {
          if (typeof data.audio !== "string") return fail("Send a voice recording.");
          const result = await transcribeWithWhisper(data.audio, text(data.language) || undefined);
          return Response.json({ ok: true, ...result });
        }
        if (tool === "emailDraft" || tool === "email") {
          const draft = draftEmail({ to: text(data.to), subject: text(data.subject), body: text(data.body) });
          const draftId = `email-${crypto.randomUUID()}`;
          await db.execute(sql`insert into integration_email_drafts (id, workspace_id, user_id, recipient, subject, body) values (${draftId}, ${ws}, ${uid}, ${draft.to}, ${draft.subject}, ${draft.body})`);
          return Response.json({ ok: true, draftId, status: draft.status, text: "Email draft saved. Approve it before sending." });
        }
        if (tool === "emailSend") {
          if (data.confirm !== true) return fail("Approve this email before sending.");
          const draftId = text(data.draftId);
          const rows:any = await db.execute(sql`select * from integration_email_drafts where id=${draftId} and workspace_id=${ws} limit 1`);
          const draft = (Array.isArray(rows) ? rows[0] : rows?.rows?.[0]);
          if (!draft) return fail("Email draft not found.");
          if (draft.status === "sent") return fail("This email was already sent.", 409);
          const claimed:any = await db.execute(sql`update integration_email_drafts set status='sending', approved_at=now(), updated_at=now() where id=${draftId} and workspace_id=${ws} and status='draft_awaiting_approval' returning id`);
          const claimedRows = Array.isArray(claimed) ? claimed : claimed?.rows;
          if (!claimedRows?.length) return fail("This email is already being sent or was sent.", 409);
          let sent;
          try {
            sent = await sendEmail({ to: draft.recipient, subject: draft.subject, body: draft.body });
          } catch (error) {
            await db.execute(sql`update integration_email_drafts set status='draft_awaiting_approval', updated_at=now() where id=${draftId} and workspace_id=${ws} and status='sending'`);
            throw error;
          }
          await db.execute(sql`update integration_email_drafts set status='sent', provider=${sent.provider}, provider_message_id=${sent.providerMessageId}, approved_at=now(), sent_at=now(), updated_at=now() where id=${draftId} and workspace_id=${ws}`);
          return Response.json({ ok: true, draftId, ...sent, text: `Email sent through ${sent.provider}.` });
        }
        if (tool === "emailSync" || tool === "emailRead") {
          return fail("Inbox reading is disabled until per-workspace Gmail OAuth is connected.", 503);
        }
        if (tool === "whatsappDraft" || tool === "whatsapp") {
          const body = text(data.body) || text(data.message);
          const links = whatsappDraftLinks(text(data.phone), body);
          const draftId = `message-${crypto.randomUUID()}`;
          await db.execute(sql`insert into integration_message_drafts (id, workspace_id, user_id, channel, recipient, body) values (${draftId}, ${ws}, ${uid}, 'whatsapp', ${text(data.phone)}, ${body.slice(0,3500)})`);
          return Response.json({ ok: true, draftId, ...links, url: links.whatsappUrl, text: "WhatsApp draft ready. Tap the link and send from your own number." });
        }
      } catch (e) {
        return fail(e instanceof Error ? e.message : "Service unavailable.", 503);
      }
      return fail("Unknown service tool.");
    }
    if (action === "buy") {
      if (!product || product.length > 90 || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000000 ||
          !Number.isInteger(paise) || paise < 100 || paise > 100000000)
        return fail("Check the item, quantity and unit budget.");
      const itemId = `pur-${crypto.randomUUID()}`;
      await getDb().insert(purchases).values({ id: itemId, ownerUserId: uid, workspaceId: ws, product, quantity, paise, status: "Review" });
      return Response.json({ id: itemId });
    }
    if (["quote", "decide", "track"].includes(action)) {
      if (typeof id !== "string" || !id || id.length > 100) return fail("Invalid request.");
      const [current] = await getDb().select().from(purchases)
        .where(and(eq(purchases.id, id), eq(purchases.ownerUserId, uid))).limit(1);
      if (!current) return fail("Invalid request.");
      const order = { ...current, ledger: current.ledger ?? undefined } as unknown as Order;
      try { transition(order, data, new Date().toISOString()); }
      catch (e) { return fail(e instanceof Error ? e.message : "Check request details.", 409); }
      await getDb().update(purchases)
        .set({ status: order.status, ledger: (order.ledger ?? null) as Record<string, unknown> | null, updatedAt: new Date() })
        .where(eq(purchases.id, id));
      return Response.json({ ledger: order.ledger, status: order.status });
    }
    return fail("Unknown action");
  } catch {
    return fail("Could not save that change. Refresh and try again.");
  }
}
