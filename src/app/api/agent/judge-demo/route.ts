import { NextResponse } from "next/server";
import { extractStoryDeterministic, proposalsFor, runSpecialists } from "@/lib/agent-flow";
import { buildProactiveReminders } from "@/lib/reminders";
import { REGIONAL_PACKS } from "@/lib/regional-packs";
import { buildSupplierDraft } from "@/lib/supplier-drafts";
import { computeGrowthOutcomes } from "@/lib/growth-outcomes";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
/** Public read-only personal-setup example (tailor, cotton fabric). No auth, no DB, no persistence, no approval rights. */
export async function GET() {
  const story = "Meri silai ki dukaan hai. 500 metre cotton kapda chahiye, 120 rupaye per metre se neeche total milakar.";
  const memory = extractStoryDeterministic(story);
  const result = runSpecialists(memory);
  const draft = buildSupplierDraft({ supplierName: result.best.supplier, isSimulated: true, channel: "whatsapp", purpose: "po_summary", language: "hi", itemName: memory.itemLabel, quantity: memory.quantity, targetUnitPaise: result.best.landedPaise, pooledTotalQty: result.pool.totalUnits });
  return NextResponse.json({
    readOnly: true, approvalRights: false, persistence: "none", simulated: true,
    notice: "Personal setup example: simulated suppliers, no login, nothing is saved, no order can be approved or sent from here.",
    story, memory, proposals: proposalsFor(memory, "deterministic"),
    quotes: result.quotes, trace: result.trace, pool: result.pool, best: result.best,
    savingPaise: result.saving.totalPaise, totalPaise: result.totalPaise, hindiSummary: result.hindiSummary,
    draftPreview: draft, regionalPacks: REGIONAL_PACKS,
    reminders: buildProactiveReminders({ stock: [{ itemSku: "simulated-stock", itemName: "Stock item (simulated)", onHandQty: 150, reorderAtQty: 300, dailyBurnQty: 30 }], pendingApprovals: 1, poolHoursLeft: 999, gstDueInDays: 999 }),
    growthExample: { ...computeGrowthOutcomes({ totalSavedPaise: result.saving.totalPaise, completedPooledOrders: 1, totalOrders: 1, guardBlocksHeeded: 1, onTimeApprovals: 1 }), label: "Simulated example from this tour, not a real workspace record" },
  }, { headers: { "Cache-Control": "public, max-age=60" } });
}
export async function POST() {
  return NextResponse.json({ error: "READ_ONLY", message: "This example is read-only. Approvals, orders and sending are disabled here. Sign in to use your own workspace." }, { status: 403 });
}
