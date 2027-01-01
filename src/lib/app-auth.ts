import { cookies } from "next/headers";
import { desc, eq } from "drizzle-orm";
import { getDb, purchases } from "@/db";
import { ensureInitialised } from "@/db/init";
import {
  getSessionFromRequest,
  SESSION_COOKIE_NAME,
  WORKSPACE_COOKIE_NAME,
  type SessionContext,
} from "./auth";

/**
 * Server-only adapter for the exact zip UI.
 * The zip dashboard page calls auth.session() and payload.find({collection:'purchases'}).
 * This preserves that exact UI file while the single backend auth system
 * (users/workspaces/sessions in Neon) remains the source of truth.
 */
export async function sessionFromCookies(): Promise<SessionContext | null> {
  const store = await cookies();
  const session = store.get(SESSION_COOKIE_NAME)?.value;
  if (!session) return null;
  await ensureInitialised();
  const workspace = store.get(WORKSPACE_COOKIE_NAME)?.value;
  const cookie = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(session)}`,
    workspace ? `${WORKSPACE_COOKIE_NAME}=${encodeURIComponent(workspace)}` : "",
  ]
    .filter(Boolean)
    .join("; ");
  return getSessionFromRequest(
    new Request("http://localhost/workspace", { headers: { cookie } })
  );
}

export function createAppAuth(_collection: "users") {
  async function session() {
    const ctx = await sessionFromCookies();
    if (!ctx) return null;
    const user = {
      id: ctx.user.id,
      name: ctx.user.fullName,
      email: ctx.user.email,
      collection: "users" as const,
    };
    const payload = {
      async find(_args: Record<string, unknown>) {
        const db = getDb();
        const rows = await db
          .select({
            id: purchases.id,
            product: purchases.product,
            quantity: purchases.quantity,
            paise: purchases.paise,
            status: purchases.status,
            createdAt: purchases.createdAt,
          })
          .from(purchases)
          .where(eq(purchases.ownerUserId, ctx.user.id))
          .orderBy(desc(purchases.createdAt));
        return {
          docs: rows.map((r) => ({
            ...r,
            status: r.status as "Review" | "Approved" | "Declined",
            createdAt: r.createdAt.toISOString(),
          })),
        };
      },
    };
    return { user, payload, headers: new Headers(), ctx };
  }
  return { session };
}

export const auth = createAppAuth("users");
