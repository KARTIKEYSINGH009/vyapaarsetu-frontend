import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_CORS_ORIGINS } from "@/lib/env";

/**
 * CORS for the split frontend. Only allowlisted origins are echoed back,
 * always with credentials allowed (the session cookie must travel).
 * Extra origins come from CORS_ORIGINS (comma-separated).
 */
function allowedOrigins(): Set<string> {
  const extra = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return new Set([...DEFAULT_CORS_ORIGINS, ...extra]);
}

function applyCors(response: NextResponse, origin: string | null): NextResponse {
  if (origin && allowedOrigins().has(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Vary", "Origin");
  }
  return response;
}

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");
  const requestId = request.headers.get("x-request-id") || crypto.randomUUID();

  if (request.method === "OPTIONS") {
    const preflight = new NextResponse(null, { status: 204 });
    if (origin && allowedOrigins().has(origin)) {
      preflight.headers.set(
        "Access-Control-Allow-Methods",
        "GET, POST, PATCH, DELETE, OPTIONS"
      );
      preflight.headers.set(
        "Access-Control-Allow-Headers",
        "content-type, x-request-id, x-workspace-id"
      );
      preflight.headers.set("Access-Control-Max-Age", "86400");
    }
    preflight.headers.set("x-request-id", requestId);
    return applyCors(preflight, origin);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("x-request-id", requestId);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }
  return applyCors(response, origin);
}

export const config = {
  matcher: ["/api/:path*"],
};
