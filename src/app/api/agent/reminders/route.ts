import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { ensureInitialised } from "@/db/init";
import { agentApprovals, agentStockItems, getDb } from "@/db";
import { requireWorkspaceContext } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { buildProactiveReminders } from "@/lib/reminders";
import { getRequestId } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "workspace:read" });
    const db = getDb();
    // Simulated stock seed, labelled, tenant-scoped; reminders compute from it plus real pending approvals.
    await db.insert(agentStockItems).values({ id: `astock-${crypto.randomUUID()}`, workspaceId: ctx.activeWorkspace.id, itemSku: "simulated-stock", itemName: "Stock item (simulated)", onHandQty: 150, reorderAtQty: 300, dailyBurnQty: 30, simulated: true }).onConflictDoNothing();
    const stock = await db.select().from(agentStockItems).where(eq(agentStockItems.workspaceId, ctx.activeWorkspace.id));
    const pending = await db.select({ id: agentApprovals.id }).from(agentApprovals).where(and(eq(agentApprovals.workspaceId, ctx.activeWorkspace.id), eq(agentApprovals.status, "pending")));
    const reminders = buildProactiveReminders({ stock: stock.map((s) => ({ itemSku: s.itemSku, itemName: s.itemName, onHandQty: s.onHandQty, reorderAtQty: s.reorderAtQty, dailyBurnQty: s.dailyBurnQty })), pendingApprovals: pending.length, poolHoursLeft: 999, gstDueInDays: 999 });
    return NextResponse.json({ reminders, stock, pendingApprovals: pending.length, simulated: true, requestId }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
