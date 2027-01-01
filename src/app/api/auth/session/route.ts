import { NextResponse } from "next/server";
import { ensureInitialised } from "@/db/init";
import { requireWorkspaceContext, SESSION_COOKIE_NAME } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { loadFigmaWorkspace } from "@/lib/figma-workspace-state";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getClientIpHash, getRequestId } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Figma v11 SPA session probe: { user: { email }, workspace: Data | null }.
 * workspace is null until the SPA first saves, which the SPA reads as a
 * fresh account needing onboarding. Unauthenticated requests get 401,
 * which the SPA reads as guest mode.
 */
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    if (!request.headers.get("cookie")?.includes(`${SESSION_COOKIE_NAME}=`)) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } });
    }
    await ensureInitialised();
    await enforceRateLimit({
      bucketKey: `figma:session:ip:${getClientIpHash(request)}`,
      limit: 1200,
      windowSeconds: 3600,
    });
    const ctx = await requireWorkspaceContext(request, { permission: "workspace:read" });
    const workspace = await loadFigmaWorkspace(ctx.activeWorkspace.id);
    return NextResponse.json(
      { user: { email: ctx.user.email }, workspace, requestId },
      { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
