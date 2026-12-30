import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import {
  consentRecords,
  getDb,
  platformAuditLogs,
  purchases,
  sessions,
  users,
  workspaceMembers,
  workspaces,
} from "@/db";
import { ensureInitialised } from "@/db/init";
import { buildAuditInsertRow } from "@/lib/audit";
import {
  buildNewSessionRow,
  clearSessionCookies,
  createSession,
  extractCookieValue,
  getSessionFromRequest,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
  setSessionCookies,
} from "@/lib/auth";
import { hashPassword, runDummyPasswordCheck, verifyPassword } from "@/lib/crypto";
import { getServerEnv } from "@/lib/env";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getClientIpHash, getRequestId, slugifyWorkspaceName } from "@/lib/request-security";

/**
 * Server-side implementation of the exact zip UI workspace actions.
 * UI files are byte-for-byte from the zip; this route is backend only and
 * matches the zip request/response shapes: GET {active}; POST actions
 * signup/login/logout/buy/decide -> {ok:true} or {id}, errors {error}.
 * Single auth system: backend users/workspaces/sessions.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET(request: Request) {
  try {
    await ensureInitialised();
    const ctx = await getSessionFromRequest(request);
    return Response.json(
      { active: !!ctx },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return Response.json(
      { active: false },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  }
}

export async function POST(req: Request) {
  if (
    req.headers.get("x-workspace") !== "1" ||
    !(req.headers.get("content-type") || "").startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Invalid request", 403);
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") return fail("Invalid form");
  const { action, password, quantity, paise, id, status } = data;
  const text = (s: unknown) => (typeof s === "string" ? s.trim() : "");
  const email = text(data.email).toLowerCase();
  const name = text(data.name);
  const product = text(data.product);
  const requestId = getRequestId(req);
  const ipHash = getClientIpHash(req);
  try {
    await ensureInitialised();
    if (action === "signup" || action === "login") {
      if (
        !/^\S+@\S+\.\S+$/.test(email) ||
        email.length > 254 ||
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 128
      )
        return fail("Use a valid email and a password of 8–128 characters.");
      await enforceRateLimit({
        bucketKey: `workspace:${action}:ip:${ipHash}`,
        limit: action === "signup" ? 8 : 20,
        windowSeconds: 3600,
      });
      const db = getDb();
      if (action === "signup") {
        if (!name || name.length > 50) return fail("Enter a name up to 50 characters.");
        const existing = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (existing.length > 0)
          return fail("Could not create this account. If already registered, sign in.");
        const env = getServerEnv();
        const userId = `usr-${crypto.randomUUID()}`;
        const workspaceId = `ws-${crypto.randomUUID()}`;
        const slug = `${slugifyWorkspaceName(name)}-${crypto.randomBytes(3).toString("hex")}`;
        const passwordHash = await hashPassword(password);
        const { rawToken, row: sessionRow } = buildNewSessionRow({
          userId,
          activeWorkspaceId: workspaceId,
          request: req,
        });
        const auditRow = buildAuditInsertRow({
          workspaceId,
          actorUserId: userId,
          actorType: "user",
          actorLabel: email,
          action: "auth.registered",
          severity: "info",
          entityType: "workspace",
          entityId: workspaceId,
          requestId,
          ipHash,
          prevHash: null,
          payload: { source: "exact-ui-workspace", role: "owner" },
        });
        await db.batch([
          db.insert(users).values({
            id: userId,
            email,
            passwordHash,
            fullName: name,
            preferredLocale: "en",
            isPlatformAdmin: env.adminEmailSet.has(email),
          }),
          db.insert(workspaces).values({ id: workspaceId, name, slug }),
          db.insert(workspaceMembers).values({
            id: `wm-${crypto.randomUUID()}`,
            workspaceId,
            userId,
            role: "owner",
          }),
          db.insert(consentRecords).values({
            id: `cns-${crypto.randomUUID()}`,
            userId,
            workspaceId,
            purpose: "account_terms",
            version: "exact-ui-v1",
            granted: true,
            locale: "en",
            ipHash,
          }),
          db.insert(sessions).values(sessionRow),
          db.insert(platformAuditLogs).values(auditRow),
        ]);
        const response = NextResponse.json({ ok: true });
        setSessionCookies(response, rawToken, workspaceId);
        return response;
      }
      const userRows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const user = userRows[0];
      if (!user) {
        await runDummyPasswordCheck(password);
        return fail("Check your email and password or try again later.");
      }
      const valid = !user.disabledAt && (await verifyPassword(password, user.passwordHash));
      if (!valid) return fail("Check your email and password or try again later.");
      const memberRows = await db
        .select({ id: workspaces.id })
        .from(workspaceMembers)
        .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
        .where(eq(workspaceMembers.userId, user.id))
        .orderBy(asc(workspaceMembers.createdAt), asc(workspaces.id));
      if (!memberRows[0]) return fail("Check your email and password or try again later.");
      const { rawToken } = await createSession({
        userId: user.id,
        activeWorkspaceId: memberRows[0].id,
        request: req,
      });
      const response = NextResponse.json({ ok: true });
      setSessionCookies(response, rawToken, memberRows[0].id);
      return response;
    }
    if (action === "logout") {
      await revokeSessionByToken(extractCookieValue(req, SESSION_COOKIE_NAME));
      const response = NextResponse.json({ ok: true });
      clearSessionCookies(response);
      return response;
    }
    const ctx = await getSessionFromRequest(req);
    if (!ctx) return fail("Sign in again to continue.", 401);
    const db = getDb();
    if (action === "buy") {
      if (
        !product ||
        product.length > 90 ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 1000000 ||
        !Number.isInteger(paise) ||
        paise < 100 ||
        paise > 100000000
      )
        return fail("Check the item, quantity and unit budget.");
      const purchaseId = crypto.randomUUID();
      await db.insert(purchases).values({
        id: purchaseId,
        ownerUserId: ctx.user.id,
        workspaceId: ctx.activeWorkspace.id,
        product,
        quantity,
        paise,
        status: "Review",
      });
      return Response.json({ id: purchaseId });
    }
    if (action === "decide") {
      if (
        typeof id !== "string" ||
        !id ||
        id.length > 100 ||
        !["Approved", "Declined"].includes(status)
      )
        return fail("Invalid decision.");
      await db
        .update(purchases)
        .set({ status, updatedAt: new Date() })
        .where(and(eq(purchases.id, id), eq(purchases.ownerUserId, ctx.user.id)));
      return Response.json({ ok: true });
    }
    return fail("Unknown action");
  } catch {
    return fail(
      action === "signup"
        ? "Could not create this account. If already registered, sign in."
        : action === "login"
          ? "Check your email and password or try again later."
          : "Could not save that change. Refresh and try again."
    );
  }
}
