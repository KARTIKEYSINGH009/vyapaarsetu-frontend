import { requireWorkspaceContext } from "./auth";
import { enforceRateLimit } from "./rate-limit";
import { assertSameOrigin } from "./request-security";

/**
 * Legacy demo procurement routes are no longer public. Every read needs an
 * authenticated workspace; every mutation also needs same-origin and a
 * rate limit. Responses are never publicly cacheable.
 */
export async function guardLegacy(
  request: Request,
  permission: "rfq:read" | "rfq:write" | "audit:read",
  bucket: string,
) {
  assertSameOrigin(request);
  const ctx = await requireWorkspaceContext(request, { permission });
  await enforceRateLimit({
    bucketKey: `legacy:${bucket}:${ctx.activeWorkspace.id}`,
    limit: permission === "rfq:write" ? 30 : 120,
    windowSeconds: 3600,
  });
  return ctx;
}

export const NO_STORE = { "Cache-Control": "private, no-store" } as const;
