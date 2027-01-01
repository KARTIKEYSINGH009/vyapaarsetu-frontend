import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { ensureInitialised } from "@/db/init";
import { backgroundJobs, getDb } from "@/db";
import { requireWorkspaceContext } from "@/lib/auth";
import { runJobById } from "@/lib/bridge-service";
import { AppError, errorResponse } from "@/lib/errors";
import { mapFigmaJob } from "@/lib/figma-adapter";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getRequestId, safeReadJson } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Figma v11 SPA job retry. Only the session's active workspace's own job
 * can be retried (other workspaces' ids 404, leaking nothing). A failed,
 * dead, queued or stale-running job is reset to queued with attempts
 * cleared and run_after pulled to now, then run synchronously through
 * the existing runJobById claim path; a completed or freshly running job
 * is returned unchanged. Status is mapped to pending/completed/failed.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({
      bucketKey: `figma:jobs:retry:${ctx.activeWorkspace.id}`,
      limit: 30,
      windowSeconds: 3600,
    });

    const { id } = await params;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
      throw new AppError(404, "NOT_FOUND", "Job not found.");
    }
    if (request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      const body = await safeReadJson(request, 4 * 1024);
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new AppError(400, "VALIDATION_ERROR", "Expected a JSON object body.");
      }
    }

    const workspaceId = ctx.activeWorkspace.id;
    const db = getDb();
    const [job] = await db
      .select()
      .from(backgroundJobs)
      .where(and(eq(backgroundJobs.id, id), eq(backgroundJobs.workspaceId, workspaceId)))
      .limit(1);
    if (!job) throw new AppError(404, "NOT_FOUND", "Job not found.");

    const freshRunning =
      job.status === "running" && Date.now() - job.updatedAt.getTime() < 5 * 60 * 1000;
    if (job.status === "succeeded" || freshRunning) {
      return NextResponse.json(
        { job: mapFigmaJob(job), requestId },
        { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } },
      );
    }

    // Guard on the observed status so a concurrent retry/run wins cleanly;
    // runJobById's atomic claim then decides who actually executes.
    await db
      .update(backgroundJobs)
      .set({ status: "queued", attempts: 0, runAfter: new Date(), lastError: null, updatedAt: new Date() })
      .where(
        and(
          eq(backgroundJobs.id, id),
          eq(backgroundJobs.workspaceId, workspaceId),
          eq(backgroundJobs.status, job.status),
        ),
      );

    const result = await runJobById(workspaceId, id);
    if (!result.job) throw new AppError(404, "NOT_FOUND", "Job not found.");
    return NextResponse.json(
      { job: mapFigmaJob(result.job), requestId },
      { headers: { "x-request-id": requestId, "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
