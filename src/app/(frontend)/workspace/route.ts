import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb, purchases } from "@/db";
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

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) => Response.json({ error }, { status });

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
    ? { fullName: data.name, email: data.email, password: data.password, businessName: data.name, termsAccepted: true }
    : action === "login" ? { email: data.email, password: data.password } : {};
  const handler = action === "signup" ? register : action === "login" ? login : logout;
  const res = await handler(new Request(`${origin}/api/auth/${action}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, cookie: req.headers.get("cookie") || "" },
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
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") return fail("Invalid form");
  const { action, password, quantity, paise, id } = data;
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
    const state = await loadZipState(ws);
    if (action === "profile") {
      const details = normalize(data.details), errors = validate(details);
      if (Object.keys(errors).length) return Response.json({ errors, error: "Correct the highlighted fields." }, { status: 422 });
      if (data.confirm !== true) return fail("Confirm your information before saving.");
      await saveZipState(ws, uid, { zipProfile: details });
      return Response.json({ ok: true });
    }
    if (!state.profile && !(action === "service" && data.tool === "status"))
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
      if (data.tool === "status")
        return Response.json({ userId: uid, tools: { chat: false, browser: false, voice: false, whatsapp: false, email: false, payment: false } });
      return fail("Not configured for this workspace.");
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
