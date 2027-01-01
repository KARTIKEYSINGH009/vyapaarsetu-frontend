import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { agentApprovals, agentGrowthRecords, agentPurchaseOrders, agentRuns, getDb } from "@/db";
import { writeAuditEvent } from "@/lib/audit";
import { requireWorkspaceContext } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
import { orderTotalPaise } from "@/lib/money";
import { enforceRateLimit } from "@/lib/rate-limit";
import { hasPermission } from "@/lib/rbac";
import { assertSameOrigin, getClientIpHash, getRequestId, safeReadJson } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
const Body = z.object({ decision: z.enum(["approve", "reject"]) });
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request);
    await enforceRateLimit({ bucketKey: `agent:decision:${ctx.activeWorkspace.id}`, limit: 60, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 4 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Approve or reject.");
    const permission = parsed.data.decision === "approve" ? "order:approve" : "order:reject";
    if (!hasPermission(ctx.activeWorkspace.role, permission)) throw new AppError(403, "FORBIDDEN", `Role '${ctx.activeWorkspace.role}' cannot ${parsed.data.decision} orders.`);
    const { id: approvalId } = await params;
    const db = getDb();
    const [approval] = await db.select().from(agentApprovals).where(and(eq(agentApprovals.id, approvalId), eq(agentApprovals.workspaceId, ctx.activeWorkspace.id))).limit(1);
    if (!approval) throw new AppError(404, "NOT_FOUND", "Approval not found in this workspace.");
    const [run] = await db.select().from(agentRuns).where(and(eq(agentRuns.id, approval.runId), eq(agentRuns.workspaceId, ctx.activeWorkspace.id))).limit(1);
    if (!run) throw new AppError(404, "NOT_FOUND", "Agent run not found.");
    const desired = parsed.data.decision === "approve" ? "approved" : "rejected";
    if (approval.status !== "pending" && approval.status !== desired) throw new AppError(409, "CONFLICT", `Approval already ${approval.status}.`);
    // Guard check before any status write, so a blocked approval is never
    // left stuck as approved.
    if (desired === "approved" && run.bestLandedPaise > run.ceilingPaise) throw new AppError(409, "CONFLICT", "Guard block: best price is above the confirmed ceiling.");
    let firstDecision = approval.status === "pending";
    if (firstDecision) {
      const claimed = await db.update(agentApprovals).set({ status: desired, decidedByUserId: ctx.user.id, decidedAt: new Date() }).where(and(eq(agentApprovals.id, approvalId), eq(agentApprovals.workspaceId, ctx.activeWorkspace.id), eq(agentApprovals.status, "pending"))).returning({ id: agentApprovals.id });
      if (claimed.length === 0) {
        // A concurrent decision won. Re-read: same decision stays idempotent,
        // a conflicting one 409s without touching run status, PO or audit.
        const [now] = await db.select().from(agentApprovals).where(and(eq(agentApprovals.id, approvalId), eq(agentApprovals.workspaceId, ctx.activeWorkspace.id))).limit(1);
        if (!now || now.status !== desired) throw new AppError(409, "CONFLICT", `Approval already ${now?.status ?? "decided"}.`);
        firstDecision = false;
      } else {
        await db.update(agentRuns).set({ status: desired }).where(and(eq(agentRuns.id, run.id), eq(agentRuns.workspaceId, ctx.activeWorkspace.id)));
      }
    }
    let purchaseOrder = null; let growthRecord = null;
    if (desired === "approved") {
      const poNumber = `VS-SIM-${approvalId.replace(/[^a-zA-Z0-9]/g, "").slice(-10).toUpperCase()}`;
      await db.insert(agentPurchaseOrders).values({ id: `apo-${crypto.randomUUID()}`, workspaceId: ctx.activeWorkspace.id, approvalId, runId: run.id, poNumber, supplierName: run.bestSupplier, itemLabel: String((Array.isArray(run.quotes) ? (run.quotes[0] as any)?.itemLabel : null) ?? "Business order (simulated)"), quantity: run.quantity, landedPaise: run.bestLandedPaise, totalPaise: orderTotalPaise(run.bestLandedPaise, run.quantity), savingPaise: run.savingPaise, status: "issued_simulated", simulated: true }).onConflictDoNothing();
      await db.insert(agentGrowthRecords).values({ id: `agrow-${crypto.randomUUID()}`, workspaceId: ctx.activeWorkspace.id, approvalId, runId: run.id, savingPaise: run.savingPaise, stockOutAvoided: true, recordLabel: "Simulated pooled order saved money and avoided a stock-out; record ready for SHG or bank review.", simulated: true }).onConflictDoNothing();
      [purchaseOrder] = await db.select().from(agentPurchaseOrders).where(and(eq(agentPurchaseOrders.approvalId, approvalId), eq(agentPurchaseOrders.workspaceId, ctx.activeWorkspace.id))).limit(1);
      [growthRecord] = await db.select().from(agentGrowthRecords).where(and(eq(agentGrowthRecords.approvalId, approvalId), eq(agentGrowthRecords.workspaceId, ctx.activeWorkspace.id))).limit(1);
    }
    if (firstDecision) await writeAuditEvent({ workspaceId: ctx.activeWorkspace.id, actorUserId: ctx.user.id, actorType: "user", actorLabel: ctx.user.email, action: `agent.approval_${desired}`, severity: desired === "approved" ? "approved" : "info", entityType: "agent_approval", entityId: approvalId, requestId, ipHash: getClientIpHash(request), payload: { runId: run.id, poNumber: purchaseOrder?.poNumber ?? null, savingPaise: run.savingPaise, simulated: true } });
    return NextResponse.json({ approvalId, status: desired, idempotent: !firstDecision, purchaseOrder, growthRecord, simulated: true, requestId }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
