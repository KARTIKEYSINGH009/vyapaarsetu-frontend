import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { agentBusinessStories, agentMemoryProposals, getDb } from "@/db";
import { writeAuditEvent } from "@/lib/audit";
import { requireWorkspaceContext } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIpHash, getRequestId, safeReadJson } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
const Body = z.object({
  decision: z.enum(["confirm", "reject"]).default("confirm"),
  corrections: z.object({
    quantity: z.number().int().min(0).max(100000).optional(),
    ceilingPaise: z.number().int().min(0).max(10000000).optional(),
  }).optional(),
});
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `agent:confirm:${ctx.activeWorkspace.id}`, limit: 60, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 4 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Confirm or reject the memory.");
    const { id: storyId } = await params;
    const db = getDb();
    const [story] = await db.select().from(agentBusinessStories).where(and(eq(agentBusinessStories.id, storyId), eq(agentBusinessStories.workspaceId, ctx.activeWorkspace.id))).limit(1);
    if (!story) throw new AppError(404, "NOT_FOUND", "Business story not found in this workspace.");
    const status = parsed.data.decision === "confirm" ? "confirmed" : "rejected";
    if (status === "confirmed" && parsed.data.corrections) {
      const { quantity, ceilingPaise } = parsed.data.corrections;
      if (quantity !== undefined) {
        await db.update(agentMemoryProposals)
          .set({ value: quantity, displayValue: quantity > 0 ? `${quantity.toLocaleString("en-IN")} units` : "Not told yet — how many?", source: "owner_corrected" })
          .where(and(eq(agentMemoryProposals.storyId, storyId), eq(agentMemoryProposals.workspaceId, ctx.activeWorkspace.id), eq(agentMemoryProposals.field, "quantity")));
      }
      if (ceilingPaise !== undefined) {
        await db.update(agentMemoryProposals)
          .set({ value: ceilingPaise, displayValue: ceilingPaise > 0 ? `₹${(ceilingPaise / 100).toFixed(2)} per unit, delivery and tax included where they apply` : "Not told yet — your maximum per unit?", source: "owner_corrected" })
          .where(and(eq(agentMemoryProposals.storyId, storyId), eq(agentMemoryProposals.workspaceId, ctx.activeWorkspace.id), eq(agentMemoryProposals.field, "ceilingPaise")));
      }
    }
    if (story.status !== status) {
      await db.update(agentMemoryProposals).set({ status, decidedAt: new Date() }).where(and(eq(agentMemoryProposals.storyId, storyId), eq(agentMemoryProposals.workspaceId, ctx.activeWorkspace.id)));
      await db.update(agentBusinessStories).set({ status, updatedAt: new Date() }).where(and(eq(agentBusinessStories.id, storyId), eq(agentBusinessStories.workspaceId, ctx.activeWorkspace.id)));
      await writeAuditEvent({ workspaceId: ctx.activeWorkspace.id, actorUserId: ctx.user.id, actorType: "user", actorLabel: ctx.user.email, action: `agent.memory_${status}`, entityType: "agent_business_story", entityId: storyId, requestId, ipHash: getClientIpHash(request), payload: { decision: parsed.data.decision } });
    }
    const proposals = await db.select().from(agentMemoryProposals).where(and(eq(agentMemoryProposals.storyId, storyId), eq(agentMemoryProposals.workspaceId, ctx.activeWorkspace.id)));
    return NextResponse.json({ storyId, status, proposals, requestId }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
