import { NextResponse } from "next/server";
import { ensureInitialised } from "@/db/init";
import { requireWorkspaceContext } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { parseFigmaWorkspacePatch } from "@/lib/figma-adapter";
import {
  loadFigmaWorkspaceOrBlank,
  saveFigmaWorkspacePatch,
} from "@/lib/figma-workspace-state";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getRequestId, safeReadJson } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** Figma v11 SPA workspace document for the session's active workspace. */
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "workspace:read" });
    await enforceRateLimit({
      bucketKey: `figma:workspace:get:${ctx.activeWorkspace.id}`,
      limit: 600,
      windowSeconds: 3600,
    });
    const workspace = await loadFigmaWorkspaceOrBlank(ctx.activeWorkspace.id);
    return NextResponse.json(
      { workspace, requestId },
      { headers: { ...NO_STORE, "x-request-id": requestId } },
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

/**
 * Merge a partial Data document into the active workspace's stored state.
 * jobs/audit in the body are read-only projections and are stripped by
 * validation; the response carries the full merged document with fresh
 * projections. Viewers (no rfq:write) cannot save.
 */
export async function PATCH(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({
      bucketKey: `figma:workspace:patch:${ctx.activeWorkspace.id}`,
      limit: 600,
      windowSeconds: 3600,
    });
    const patch = parseFigmaWorkspacePatch(await safeReadJson(request, 1024 * 1024));
    const workspace = await saveFigmaWorkspacePatch(ctx.activeWorkspace.id, ctx.user.id, patch);
    return NextResponse.json(
      { workspace, requestId },
      { headers: { ...NO_STORE, "x-request-id": requestId } },
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
