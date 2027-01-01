import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { agentWorkspaceChats, getDb } from "@/db";
import { requireWorkspaceContext } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getRequestId, safeReadJson } from "@/lib/request-security";
import { boundChatLog } from "@/lib/task-routing";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

const Body = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  title: z.string().trim().min(1).max(120).default("New chat"),
  agentIndex: z.number().int().min(0).max(5).default(2),
  pinned: z.boolean().default(false),
  turns: z.array(z.object({ q: z.string().max(4000), a: z.string().max(10000), i: z.number().int().min(0).max(5) })).max(60).default([]),
});

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:read" });
    const chats = await getDb().select().from(agentWorkspaceChats)
      .where(eq(agentWorkspaceChats.workspaceId, ctx.activeWorkspace.id))
      .orderBy(desc(agentWorkspaceChats.updatedAt)).limit(40);
    return NextResponse.json({ chats, requestId }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `agent:chats:${ctx.activeWorkspace.id}`, limit: 240, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 256 * 1024));
    if (!parsed.success) return NextResponse.json({ error: "Invalid chat." }, { status: 400 });
    const db = getDb();
    const turns = boundChatLog(parsed.data.turns);
    const values = {
      title: parsed.data.title, agentIndex: parsed.data.agentIndex,
      pinned: parsed.data.pinned, turns, updatedAt: new Date(),
    };
    if (parsed.data.id) {
      const [row] = await db.update(agentWorkspaceChats).set(values)
        .where(and(eq(agentWorkspaceChats.id, parsed.data.id), eq(agentWorkspaceChats.workspaceId, ctx.activeWorkspace.id)))
        .returning();
      if (row) return NextResponse.json({ chat: row, requestId }, { headers: { "Cache-Control": "no-store" } });
    }
    const id = `achat-${crypto.randomUUID()}`;
    const [row] = await db.insert(agentWorkspaceChats).values({
      id, workspaceId: ctx.activeWorkspace.id, userId: ctx.user.id, ...values,
    }).returning();
    return NextResponse.json({ chat: row, requestId }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
