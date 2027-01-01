import { NextResponse } from "next/server";
import { approve } from "../../../lib/procurement";
import { errorResponse } from "../../../lib/errors";
import { getRequestId } from "../../../lib/request-security";
import { guardLegacy, NO_STORE } from "../../../lib/legacy-guard";
import { ensureInitialised } from "../../../db/init";

export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    await guardLegacy(request, "rfq:write", "approve");
    await ensureInitialised();
    return NextResponse.json({error:"Legacy simulated procurement mutations are retired. Use bridge listings and approvals.",code:"LEGACY_RETIRED"},{status:410,headers:{...NO_STORE,"x-request-id":requestId}}); // return NextResponse.json(await approve(), { headers: { ...NO_STORE, "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}
