import { NextResponse } from "next/server";
import { z } from "zod";
import { createIntent } from "../../../lib/procurement";
import { AppError, errorResponse } from "../../../lib/errors";
import { getRequestId, safeReadJson } from "../../../lib/request-security";
import { guardLegacy, NO_STORE } from "../../../lib/legacy-guard";
import { ensureInitialised } from "../../../db/init";
export const dynamic = "force-dynamic";
const Body = z.object({
  transcript: z.string().min(1).max(500),
  quantity: z.number().int().positive().max(100000),
  ceilingPaise: z.number().int().positive().max(1000000),
  deadlineLabel: z.string().min(1).max(40),
});
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await guardLegacy(request, "rfq:write", "intent");
    await ensureInitialised();
    const parsed = Body.safeParse(await safeReadJson(request, 8 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Invalid intent body.");
    return NextResponse.json({error:"Legacy simulated procurement mutations are retired. Use bridge listings and approvals.",code:"LEGACY_RETIRED"},{status:410,headers:{...NO_STORE,"x-request-id":requestId}}); // const intent = await createIntent(parsed.data);
  } catch (err) { return errorResponse(err, requestId); }
}
