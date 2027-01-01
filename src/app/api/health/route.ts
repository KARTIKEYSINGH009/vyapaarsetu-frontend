import { NextResponse } from "next/server";
import { ensureInitialised } from "../../../db/init";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { integrationStatus } from "@/lib/integrations";
import { getRequestId } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function readiness() {
  const integrations = integrationStatus();
  return {
    browserConfigured: integrations.browser.configured,
    whisperConfigured: integrations.voice.configured,
    emailConfigured: integrations.email.configured,
    emailReadConfigured: integrations.emailRead.configured,
    whatsappOwnerSendReady: integrations.whatsapp.configured,
    llmConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
  };
}

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();
  const headers = { "x-request-id": requestId, "Cache-Control": "no-store" };
  try {
    const db = getDb();
    await Promise.race([
      ensureInitialised(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("init timeout")), 4000)),
    ]);
    await db.execute(sql`select 1 as ok`);
    return NextResponse.json(
      {
        status: "ok",
        service: "vyapaarsetu",
        db: "connected",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
        requestId,
        version: process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || "local",
        ...readiness(),
      },
      { status: 200, headers },
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        service: "vyapaarsetu",
        db: "unreachable",
        timestamp: new Date().toISOString(),
        requestId,
        ...readiness(),
      },
      { status: 503, headers },
    );
  }
}
