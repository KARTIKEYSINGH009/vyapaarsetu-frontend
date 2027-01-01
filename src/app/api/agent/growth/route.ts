import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureInitialised } from "@/db/init";
import { agentGrowthRecords, agentPurchaseOrders, agentRuns, getDb } from "@/db";
import { requireWorkspaceContext } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { computeGrowthOutcomes } from "@/lib/growth-outcomes";
import { getRequestId } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "workspace:read" });
    const db = getDb();
    const records = await db.select().from(agentGrowthRecords).where(eq(agentGrowthRecords.workspaceId, ctx.activeWorkspace.id));
    const orders = await db.select({ id: agentPurchaseOrders.id }).from(agentPurchaseOrders).where(eq(agentPurchaseOrders.workspaceId, ctx.activeWorkspace.id));
    const runs = await db.select({ id: agentRuns.id }).from(agentRuns).where(eq(agentRuns.workspaceId, ctx.activeWorkspace.id));
    const totalSavedPaise = records.reduce((sum, r) => sum + r.savingPaise, 0);
    const growth = computeGrowthOutcomes({ totalSavedPaise, completedPooledOrders: orders.length, totalOrders: orders.length, guardBlocksHeeded: runs.length, onTimeApprovals: records.length });
    return NextResponse.json({ growth, records: records.length, simulated: true, requestId }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
