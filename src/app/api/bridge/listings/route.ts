import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureInitialised } from "@/db/init";
import { getDb, listingsNeeds, listingsOffers } from "@/db";
import { requireWorkspaceContext } from "@/lib/auth";
import { enqueueAndRunMatch, visibleListings } from "@/lib/bridge-service";
import { AppError, errorResponse } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getRequestId, safeReadJson } from "@/lib/request-security";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

const Body = z.object({
  side: z.enum(["demand", "supply"]),
  ownerName: z.string().trim().min(1).max(120),
  title: z.string().trim().min(2).max(180),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().max(600).default(""),
  keywords: z.array(z.string().trim().min(1).max(40)).max(16).default([]),
  quantity: z.number().int().positive().max(10_000_000).nullable().optional(),
  minQuantity: z.number().int().positive().max(10_000_000).nullable().optional(),
  unit: z.string().trim().min(1).max(24).default("unit"),
  unitPaise: z.number().int().nonnegative().max(100_000_000).nullable().optional(),
  location: z.string().trim().max(80).default(""),
  remote: z.boolean().default(false),
  language: z.string().trim().min(2).max(12).default("en"),
});

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:read" });
    const { needs, offers } = await visibleListings(ctx.activeWorkspace.id);
    return NextResponse.json({
      needs, offers, simulatedSeeded: true,
      note: "Seeded listings are simulated. Other owners' real listings are not exposed here; matches are suggested only and nothing is contacted without approval.",
      requestId,
    }, { headers: { "Cache-Control": "no-store", "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised(); assertSameOrigin(request);
    const ctx = await requireWorkspaceContext(request, { permission: "rfq:write" });
    await enforceRateLimit({ bucketKey: `bridge:listings:${ctx.activeWorkspace.id}`, limit: 60, windowSeconds: 3600 });
    const parsed = Body.safeParse(await safeReadJson(request, 8 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Invalid bridge listing.", { details: parsed.error.issues });
    const d = parsed.data;
    const id = `${d.side === "demand" ? "need" : "offer"}-${crypto.randomUUID()}`;
    const values = {
      id, workspaceId: ctx.activeWorkspace.id, userId: ctx.user.id, ownerName: d.ownerName,
      title: d.title, category: d.category, description: d.description,
      keywords: [...new Set(d.keywords.map((k) => k.toLowerCase()))],
      quantity: d.quantity ?? null, minQuantity: d.minQuantity ?? null, unit: d.unit,
      unitPaise: d.unitPaise ?? null, location: d.location, remote: d.remote, language: d.language,
      status: "open", simulated: false, sourceLabel: "owner",
    };
    const db = getDb();
    if (d.side === "demand") await db.insert(listingsNeeds).values(values);
    else await db.insert(listingsOffers).values(values);
    const result = await enqueueAndRunMatch(ctx.activeWorkspace.id, id);
    return NextResponse.json({
      listing: { ...values, side: d.side }, matches: result.matches, job: result.job,
      emptyReason: result.matches.length ? null : "No seeded or live counterparty matches yet. VyapaarSetu will not invent people, partners or prices.",
      requestId,
    }, { status: 201, headers: { "Cache-Control": "no-store", "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}
