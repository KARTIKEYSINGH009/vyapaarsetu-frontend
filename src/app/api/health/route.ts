import { NextResponse } from "next/server";
import { ensureInitialised } from "../../../db/init";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { getRequestId } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();
  try {
    const db = getDb();
    await Promise.race([ensureInitialised(), new Promise((_,rej)=>setTimeout(()=>rej(new Error("init timeout")),4000))]);
    await db.execute(sql`select 1 as ok`);
    return NextResponse.json(
      {
        status: "ok",
        service: "vyapaarsetu",
        db: "connected",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
        requestId, version: process.env.VERCEL_GIT_COMMIT_SHA ?? "local", emailConfigured: Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM), llmConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
      },
      { status: 200, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        service: "vyapaarsetu",
        db: "unreachable",
        timestamp: new Date().toISOString(),
        requestId,
      },
      { status: 503, headers: { "x-request-id": requestId, "Cache-Control": "no-store" } }
    );
  }
}
