import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { ensureInitialised } from "@/db/init";
import { backgroundJobs, getDb } from "@/db";
import { requireWorkspaceContext } from "@/lib/auth";
import { dueJobsForWorkspace, runJobById } from "@/lib/bridge-service";
import { errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getRequestId } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:read" });
    const jobs = await getDb().select().from(backgroundJobs)
      .where(eq(backgroundJobs.workspaceId, ctx.activeWorkspace.id))
      .orderBy(desc(backgroundJobs.createdAt)).limit(25);
    return NextResponse.json({ jobs, requestId }, { headers: { "Cache-Control": "no-store", "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}

/** Runs only this workspace's due jobs. No external worker/cron is claimed. */
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `jobs:run:${ctx.activeWorkspace.id}`, limit: 60, windowSeconds: 3600 });
    const due = await dueJobsForWorkspace(ctx.activeWorkspace.id, 10);
    const results = [];
    for (const job of due) results.push(await runJobById(ctx.activeWorkspace.id, job.id));
    return NextResponse.json({
      processed: results.length,
      succeeded: results.filter((r) => r.job?.status === "succeeded").length,
      failed: results.filter((r) => r.job?.status === "failed").length,
      dead: results.filter((r) => r.job?.status === "dead").length,
      jobs: results.map((r) => r.job), requestId,
    }, { headers: { "Cache-Control": "no-store", "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}
