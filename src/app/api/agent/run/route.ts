import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { agentApprovals, agentBusinessStories, agentMemoryProposals, agentRuns, getDb } from "@/db";
import { runSpecialists, type StoryMemory } from "@/lib/agent-flow";
import { writeAuditEvent } from "@/lib/audit";
import { requireWorkspaceContext } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIpHash, getRequestId, safeReadJson } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
const Body = z.object({ storyId: z.string().trim().min(1).max(100) });
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `agent:run:${ctx.activeWorkspace.id}`, limit: 30, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 4 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Story id is required.");
    const db = getDb();
    const [story] = await db.select().from(agentBusinessStories).where(and(eq(agentBusinessStories.id, parsed.data.storyId), eq(agentBusinessStories.workspaceId, ctx.activeWorkspace.id))).limit(1);
    if (!story) throw new AppError(404, "NOT_FOUND", "Business story not found in this workspace.");
    if (story.status !== "confirmed") throw new AppError(409, "CONFLICT", "Confirm the business memory before the agents run.");
    const proposals = await db.select().from(agentMemoryProposals).where(and(eq(agentMemoryProposals.storyId, story.id), eq(agentMemoryProposals.workspaceId, ctx.activeWorkspace.id), eq(agentMemoryProposals.status, "confirmed")));
    const get = (field: string) => proposals.find((p) => p.field === field)?.value;
    const itemLabel = String(get("item") ?? "Not told yet");
    const memory: StoryMemory = {
      businessType: String(get("businessType") ?? "Small business"),
      product: itemLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "unknown",
      itemLabel, quantity: Number(get("quantity") ?? 0),
      ceilingPaise: Number(get("ceilingPaise") ?? 0), language: story.language,
    };
    if (memory.quantity <= 0 || memory.ceilingPaise <= 0 || memory.itemLabel === "Not told yet")
      throw new AppError(422, "VALIDATION_ERROR", "Tell us what you need, how many, and your maximum per unit first. The team will not invent quotes.");
    let result;
    try { result = runSpecialists(memory); }
    catch (e) { throw new AppError(422, "VALIDATION_ERROR", e instanceof Error ? e.message : "No seeded or live quote exists yet."); }
    const runId = `arun-${crypto.randomUUID()}`; const approvalId = `aappr-${crypto.randomUUID()}`;
    await db.insert(agentRuns).values({ id: runId, workspaceId: ctx.activeWorkspace.id, userId: ctx.user.id, storyId: story.id, status: "awaiting_approval", quantity: memory.quantity, ceilingPaise: memory.ceilingPaise, bestSupplier: result.best.supplier, bestLandedPaise: result.best.landedPaise, savingPaise: result.saving.totalPaise, poolFounders: result.pool.founderCount, poolUnits: result.pool.totalUnits, quotes: result.quotes, trace: result.trace, hindiSummary: result.hindiSummary, simulated: true });
    await db.insert(agentApprovals).values({ id: approvalId, workspaceId: ctx.activeWorkspace.id, runId, status: "pending" });
    await writeAuditEvent({ workspaceId: ctx.activeWorkspace.id, actorUserId: ctx.user.id, actorType: "agent", actorLabel: "VyapaarSetu specialists", action: "agent.run_completed", severity: result.guard.trap.blocked ? "blocked" : "info", entityType: "agent_run", entityId: runId, requestId, ipHash: getClientIpHash(request), payload: { approvalId, bestSupplier: result.best.supplier, bestLandedPaise: result.best.landedPaise, savingPaise: result.saving.totalPaise, guardBlockedSupplier: result.guard.trap.blocked ? result.guard.trap.supplier : null, guardBlockedLandedPaise: result.guard.trap.blocked ? result.guard.trap.landedPaise : null, poolFounders: result.pool.founderCount, poolUnits: result.pool.totalUnits, simulated: true } });
    return NextResponse.json({ runId, approvalId, status: "awaiting_approval", memory, quotes: result.quotes, trace: result.trace, pool: result.pool, guard: result.guard, best: result.best, savingPaise: result.saving.totalPaise, totalPaise: result.totalPaise, hindiSummary: result.hindiSummary, simulated: true, requestId }, { status: 201, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
