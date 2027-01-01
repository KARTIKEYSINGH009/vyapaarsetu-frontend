import { ensureInitialised } from "@/db/init";
import { errorResponse } from "@/lib/errors";
import { parseFigmaSignup } from "@/lib/figma-adapter";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  assertSameOrigin,
  getClientIpHash,
  getRequestId,
  safeReadJson,
} from "@/lib/request-security";
import { POST as register } from "../register/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Figma v11 SPA signup adapter: { email, password, name, acceptedTerms,
 * acceptedPrivacy }. Translates to the existing register contract and
 * delegates to that handler with a constructed request, so password
 * policy, consent records, workspace creation, session cookies, audit
 * and its own rate limit all stay in one place. The original Origin /
 * forwarded-for / user-agent headers are carried over so the register
 * handler's same-origin, IP-hash and session-row logic see the real
 * caller; the caller's cookies are not forwarded.
 */
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await ensureInitialised();
    assertSameOrigin(request);
    await enforceRateLimit({
      bucketKey: `figma:signup:ip:${getClientIpHash(request)}`,
      limit: 8,
      windowSeconds: 3600,
    });
    const payload = parseFigmaSignup(await safeReadJson(request, 16 * 1024));

    const headers = new Headers();
    for (const name of ["origin", "referer", "host", "x-forwarded-for", "x-real-ip", "user-agent"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    headers.set("content-type", "application/json");
    headers.set("x-request-id", requestId);

    return register(
      new Request(new URL("/api/auth/register", request.url), {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      }),
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
