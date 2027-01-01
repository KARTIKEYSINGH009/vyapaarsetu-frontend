import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { requireWorkspaceContext } from "@/lib/auth";
import { enqueueAndRunMatch, findVisibleListing, persistedMatches } from "@/lib/bridge-service";
import { AppError, errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getRequestId, safeReadJson } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
const Body = z.object({ listingId: z.string().trim().min(1).max(120) });

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:read" });
    const matches = await persistedMatches(ctx.activeWorkspace.id);
    return NextResponse.json({ matches, requestId }, { headers: { "Cache-Control": "no-store", "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `bridge:match:${ctx.activeWorkspace.id}`, limit: 120, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 2 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Listing id is required.");
    const listing = await findVisibleListing(ctx.activeWorkspace.id, parsed.data.listingId);
    if (!listing) throw new AppError(404, "NOT_FOUND", "Listing not found in this workspace or seeded catalog.");
    const result = await enqueueAndRunMatch(ctx.activeWorkspace.id, listing.id);
    return NextResponse.json({
      listing, matches: result.matches, job: result.job,
      directionLabel: listing.side === "demand" ? "Suppliers matching your need" : "Customers matching your offer",
      emptyReason: result.matches.length ? null : "No seeded or live counterparty matches yet. Nothing was invented.",
      requestId,
    }, { headers: { "Cache-Control": "no-store", "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}
