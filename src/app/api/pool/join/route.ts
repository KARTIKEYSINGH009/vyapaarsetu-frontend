import { NextResponse } from "next/server";
import { z } from "zod";
import { joinPool } from "../../../../lib/procurement";
import { AppError, errorResponse } from "../../../../lib/errors";
import { getRequestId, safeReadJson } from "../../../../lib/request-security";
import { guardLegacy, NO_STORE } from "../../../../lib/legacy-guard";
import { ensureInitialised } from "../../../../db/init";
export const dynamic = "force-dynamic";
const Body = z.object({ quantity: z.number().int().positive().max(100000) });
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await guardLegacy(request, "rfq:write", "pool-join");
    await ensureInitialised();
    const parsed = Body.safeParse(await safeReadJson(request, 4 * 1024));
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Quantity is required.");
    return NextResponse.json({error:"Legacy simulated procurement mutations are retired. Use bridge listings and approvals.",code:"LEGACY_RETIRED"},{status:410,headers:{...NO_STORE,"x-request-id":requestId}}); // return NextResponse.json(await joinPool(parsed.data.quantity), { headers: { ...NO_STORE, "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}
