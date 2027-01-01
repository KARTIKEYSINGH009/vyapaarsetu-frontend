import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { agentApprovals, agentRuns, getDb } from "@/db";
import { ensureInitialised } from "@/db/init";
import { requireWorkspaceContext } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { getRequestId } from "@/lib/request-security";
export const runtime="nodejs"; export const dynamic="force-dynamic";
export async function GET(request:Request){
 const requestId=getRequestId(request);
 try{await ensureInitialised();const ctx=await requireWorkspaceContext(request,{permission:"rfq:read"});
 const status=new URL(request.url).searchParams.get("status")||"pending";
 const rows=await getDb().select({id:agentApprovals.id,runId:agentApprovals.runId,status:agentApprovals.status,createdAt:agentApprovals.createdAt,decidedAt:agentApprovals.decidedAt,bestSupplier:agentRuns.bestSupplier,bestLandedPaise:agentRuns.bestLandedPaise,savingPaise:agentRuns.savingPaise,quantity:agentRuns.quantity,quotes:agentRuns.quotes,trace:agentRuns.trace,simulated:agentRuns.simulated}).from(agentApprovals).innerJoin(agentRuns,eq(agentApprovals.runId,agentRuns.id)).where(and(eq(agentApprovals.workspaceId,ctx.activeWorkspace.id),eq(agentApprovals.status,status))).orderBy(desc(agentApprovals.createdAt)).limit(50);
 return NextResponse.json({approvals:rows,requestId},{headers:{"x-request-id":requestId,"Cache-Control":"private, no-store"}});
 }catch(err){return errorResponse(err,requestId)}
}
