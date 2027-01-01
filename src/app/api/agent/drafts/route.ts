import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { agentApprovals, agentRuns, agentSupplierDrafts, getDb } from "@/db";
import { writeAuditEvent } from "@/lib/audit";
import { requireWorkspaceContext } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIpHash, getRequestId, safeReadJson } from "@/lib/request-security";
import { buildSupplierDraft } from "@/lib/supplier-drafts";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
const Body = z.object({
  approvalId: z.string().trim().min(1).max(100),
  purpose: z.enum(["rfq", "pool_join", "trap_decline", "po_summary"]).default("po_summary"),
  channel: z.enum(["whatsapp", "email"]).default("whatsapp"),
  language: z.enum(["hi", "en"]).default("hi"),
});
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `agent:drafts:${ctx.activeWorkspace.id}`, limit: 60, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 4 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Invalid draft request.");
    const db = getDb();
    // No invented defaults: a draft is built only from the owner's actual run.
    const [approval] = await db.select().from(agentApprovals).where(and(eq(agentApprovals.id, parsed.data.approvalId), eq(agentApprovals.workspaceId, ctx.activeWorkspace.id))).limit(1);
    if (!approval) throw new AppError(404, "NOT_FOUND", "Approval not found in this workspace.");
    if (parsed.data.purpose === "po_summary" && approval.status !== "approved") throw new AppError(409, "CONFLICT", "PO draft needs owner approval first.");
    const [run] = await db.select().from(agentRuns).where(and(eq(agentRuns.id, approval.runId), eq(agentRuns.workspaceId, ctx.activeWorkspace.id))).limit(1);
    if (!run) throw new AppError(404, "NOT_FOUND", "Agent run not found.");
    const runId = run.id; const quantity = run.quantity; const pooledTotalQty = run.poolUnits;
    const quotes = Array.isArray(run.quotes) ? run.quotes as { supplier?: string; itemLabel?: string; landedPaise?: number; blocked?: boolean }[] : [];
    const itemName = quotes.find((q) => q.itemLabel)?.itemLabel || "your item";
    let supplierName = run.bestSupplier; let targetUnitPaise = run.bestLandedPaise;
    if (parsed.data.purpose === "trap_decline") {
      const trap = quotes.find((q) => q.blocked);
      if (!trap?.supplier) throw new AppError(409, "CONFLICT", "No blocked quote in this run to decline.");
      supplierName = trap.supplier; targetUnitPaise = trap.landedPaise ?? run.ceilingPaise;
    }
    const draft = buildSupplierDraft({ supplierName, isSimulated: true, channel: parsed.data.channel, purpose: parsed.data.purpose, language: parsed.data.language, itemName, quantity, targetUnitPaise, pooledTotalQty });
    const id = `adraft-${crypto.randomUUID()}`;
    await db.insert(agentSupplierDrafts).values({ id, workspaceId: ctx.activeWorkspace.id, approvalId: parsed.data.approvalId, runId, supplierName: draft.supplierName, channel: draft.channel, purpose: draft.purpose, language: draft.language, subject: draft.subject, bodyText: draft.bodyText, status: draft.status, autoSent: false, simulated: true });
    await writeAuditEvent({ workspaceId: ctx.activeWorkspace.id, actorUserId: ctx.user.id, actorType: "agent", actorLabel: "Negotiator", action: "agent.supplier_draft_created", severity: "info", entityType: "agent_supplier_draft", entityId: id, requestId, ipHash: getClientIpHash(request), payload: { purpose: draft.purpose, supplierName, autoSent: false, simulated: true } });
    return NextResponse.json({ draft: { id, ...draft }, simulated: true, requestId }, { status: 201, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:read" });
    const drafts = await getDb().select().from(agentSupplierDrafts).where(eq(agentSupplierDrafts.workspaceId, ctx.activeWorkspace.id)).orderBy(desc(agentSupplierDrafts.createdAt)).limit(20);
    return NextResponse.json({ drafts, simulated: true, requestId }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
