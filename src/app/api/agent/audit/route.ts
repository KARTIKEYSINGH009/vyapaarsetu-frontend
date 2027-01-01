import { NextResponse } from "next/server";
import { and, desc, eq, like } from "drizzle-orm";
import { ensureInitialised } from "@/db/init";
import { getDb, platformAuditLogs } from "@/db";
import { requireWorkspaceContext } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { getRequestId } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "audit:read" });
    const entries = await getDb().select({ id: platformAuditLogs.id, action: platformAuditLogs.action, actorLabel: platformAuditLogs.actorLabel, entityType: platformAuditLogs.entityType, entityId: platformAuditLogs.entityId, payload: platformAuditLogs.payload, integrityHash: platformAuditLogs.integrityHash, createdAt: platformAuditLogs.createdAt })
      .from(platformAuditLogs)
      .where(and(eq(platformAuditLogs.workspaceId, ctx.activeWorkspace.id), like(platformAuditLogs.action, "agent.%")))
      .orderBy(desc(platformAuditLogs.createdAt)).limit(50);
    return NextResponse.json({ entries, simulated: true, requestId }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
  } catch (err) { return errorResponse(err, requestId); }
}
