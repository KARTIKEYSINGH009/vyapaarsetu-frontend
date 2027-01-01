import { NextResponse } from "next/server";
import { getApproval } from "../../../lib/procurement";
import { errorResponse } from "../../../lib/errors";
import { getRequestId } from "../../../lib/request-security";
import { guardLegacy, NO_STORE } from "../../../lib/legacy-guard";
import { ensureInitialised } from "../../../db/init";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    await guardLegacy(request, "rfq:read", "approval");
    await ensureInitialised();
    return NextResponse.json(await getApproval(), { headers: { ...NO_STORE, "x-request-id": requestId } });
  } catch (err) { return errorResponse(err, requestId); }
}
