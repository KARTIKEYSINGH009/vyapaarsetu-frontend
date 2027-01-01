import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { agentBusinessStories, agentMemoryProposals, getDb } from "@/db";
import { extractStory, proposalsFor } from "@/lib/agent-flow";
import { writeAuditEvent } from "@/lib/audit";
import { requireWorkspaceContext } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIpHash, getRequestId, safeReadJson } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
const Body = z.object({ story: z.string().trim().min(8).max(2000) });
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `agent:story:${ctx.activeWorkspace.id}`, limit: 30, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 8 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Tell your business story in a few words.");
    const { memory, provider } = await extractStory(parsed.data.story);
    const storyId = `astory-${crypto.randomUUID()}`;
    const db = getDb();
    await db.insert(agentBusinessStories).values({ id: storyId, workspaceId: ctx.activeWorkspace.id, userId: ctx.user.id, storyText: parsed.data.story, language: memory.language, extractionProvider: provider, status: "proposed" });
    const proposals = proposalsFor(memory, provider).map((p) => ({ id: `aprop-${crypto.randomUUID()}`, workspaceId: ctx.activeWorkspace.id, storyId, ...p, status: "pending" }));
    await db.insert(agentMemoryProposals).values(proposals);
    await writeAuditEvent({ workspaceId: ctx.activeWorkspace.id, actorUserId: ctx.user.id, actorType: "user", actorLabel: ctx.user.email, action: "agent.story_proposed", entityType: "agent_business_story", entityId: storyId, requestId, ipHash: getClientIpHash(request), payload: { provider, quantity: memory.quantity, ceilingPaise: memory.ceilingPaise, simulatedSuppliers: true } });
    return NextResponse.json({ storyId, provider, memory, proposals: proposals.map(({ id, field, label, value, displayValue, source, status }) => ({ id, field, label, value, displayValue, source, status })), simulated: true, requestId }, { status: 201, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
