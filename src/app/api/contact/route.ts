import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureInitialised } from "@/db/init";
import { contactMessages, getDb } from "@/db";
import { sha256Hex } from "@/lib/crypto";
import { errorResponse } from "@/lib/errors";
import { parseFigmaContact } from "@/lib/figma-adapter";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  assertSameOrigin,
  getClientIpHash,
  getRequestId,
  safeReadJson,
} from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public Figma v11 SPA contact form: { name, email, message }.
 * Persists to contact_messages (hashed IP only) and confirms acceptance;
 * no email delivery is claimed.
 */
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    assertSameOrigin(request);
    const ipHash = getClientIpHash(request);
    await enforceRateLimit({
      bucketKey: `figma:contact:ip:${ipHash}`,
      limit: 10,
      windowSeconds: 3600,
    });
    const { name, email, message } = parseFigmaContact(await safeReadJson(request, 16 * 1024));
    await enforceRateLimit({
      bucketKey: `figma:contact:email:${sha256Hex(email).slice(0, 24)}`,
      limit: 5,
      windowSeconds: 3600,
    });

    const id = `contact-${crypto.randomUUID()}`;
    await getDb().insert(contactMessages).values({ id, name, email, message, ipHash });

    return NextResponse.json(
      { accepted: true, id, requestId },
      { status: 201, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
