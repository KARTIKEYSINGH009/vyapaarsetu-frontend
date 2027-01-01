/**
 * Idempotent seed for the simulated demo network (explicit labelled example
 * dataset only, never a default business).
 * Local: run after `npm run db:push` via `npm run db:seed`.
 * Production: ensureInitialised() (src/db/init.ts) calls seedDatabase()
 * after creating tables, since the Neon secret lives only in Vercel.
 * Safe to re-run: upserts on slug / unique indexes, guard + audit seed rows
 * are only inserted once (checked by event/detail). Never creates orders.
 */
import { pathToFileURL } from "node:url";
import { eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  suppliers, founders, intents, quotes, poolMembers,
  guardEvents, browserProofs, auditLog,
} from "./schema";
import { DEMO, DEMO_SUPPLIERS, DEMO_QUOTES, DEMO_FOUNDERS, INJECTION_MESSAGE } from "../lib/demo-data";
import { landedCostPaise } from "../lib/money";
import { listingsNeeds, listingsOffers } from "./schema.agent";
import { SEEDED_LISTINGS } from "../lib/bridge-matches";
import { screenQuote, screenSupplierMessage } from "../lib/guard";

export async function seedDatabase(
  db: ReturnType<typeof getDb> = getDb(),
): Promise<void> {

  const supplierIds = new Map<string, string>();
  for (const s of DEMO_SUPPLIERS) {
    const [row] = await db.insert(suppliers)
      .values({ ...s, simulated: true })
      .onConflictDoUpdate({ target: suppliers.slug, set: { name: s.name, region: s.region } })
      .returning({ id: suppliers.id });
    supplierIds.set(s.slug, row.id);
  }

  const founderIds = new Map<string, string>();
  for (const f of DEMO_FOUNDERS) {
    const [row] = await db.insert(founders)
      .values({ ...f, simulated: true })
      .onConflictDoUpdate({ target: founders.slug, set: { displayName: f.displayName, region: f.region } })
      .returning({ id: founders.id });
    founderIds.set(f.slug, row.id);
  }

  for (const q of DEMO_QUOTES) {
    const landed = landedCostPaise(q);
    await db.insert(quotes).values({
      supplierId: supplierIds.get(q.supplierSlug)!,
      item: DEMO.item,
      basePaise: q.basePaise, freightPaise: q.freightPaise, gstPaise: q.gstPaise,
      landedPaise: landed,
      claimedLandedPaise: q.claimedLandedPaise,
      freightDisclosedUpfront: q.freightDisclosedUpfront,
      minQuantity: q.minQuantity, pooledOnly: q.pooledOnly,
      deliveryLabel: q.deliveryLabel, paymentTerms: q.paymentTerms,
      trapFlag: q.trapFlag, simulated: true,
    }).onConflictDoUpdate({
      target: [quotes.supplierId, quotes.item],
      set: { landedPaise: landed, trapFlag: q.trapFlag },
    });

    // Agent-browser proof: simulated catalogue page, read-only extraction.
    await db.insert(browserProofs).values({
      supplierId: supplierIds.get(q.supplierSlug)!,
      pageLabel: `${q.supplierSlug} catalogue — food-grade jars (simulated page)`,
      sourceLabel: "Simulated supplier catalogue",
      extracted: {
        basePaise: q.basePaise, freightPaise: q.freightPaise, gstPaise: q.gstPaise,
        landedPaise: landed, minQuantity: q.minQuantity,
        deliveryLabel: q.deliveryLabel, paymentTerms: q.paymentTerms,
        freightDisclosedUpfront: q.freightDisclosedUpfront,
      },
      readOnly: true, simulated: true,
    }).onConflictDoNothing();
  }

  // Demo intent for "You" + silent pool of five founders × 1,000.
  const youId = founderIds.get("founder-you")!;
  const existingIntent = await db.select().from(intents)
    .where(eq(intents.founderId, youId)).limit(1);
  let intentId: string;
  if (existingIntent.length > 0) {
    intentId = existingIntent[0].id;
  } else {
    const [row] = await db.insert(intents).values({
      founderId: youId, item: DEMO.item, quantity: DEMO.quantity,
      ceilingPaise: DEMO.ceilingPaise, deadlineLabel: DEMO.deadlineLabel,
      transcript: DEMO.transcript, status: "open", simulated: true,
    }).returning({ id: intents.id });
    intentId = row.id;
  }

  for (const f of DEMO_FOUNDERS) {
    await db.insert(poolMembers).values({
      founderId: founderIds.get(f.slug)!,
      intentId: f.slug === "founder-you" ? intentId : null,
      item: DEMO.item, quantity: 1000, simulated: true,
    }).onConflictDoNothing();
  }

  // Business Bridge seeded listings: multi-trade, simulated, workspace-free.
  for (const listing of SEEDED_LISTINGS) {
    const values = {
      id: listing.id, workspaceId: null, userId: null, ownerName: listing.ownerName,
      title: listing.title, category: listing.category, description: listing.description,
      keywords: listing.keywords, quantity: listing.quantity, minQuantity: listing.minQuantity,
      unit: listing.unit, unitPaise: listing.unitPaise, location: listing.location,
      remote: listing.remote, language: listing.language, status: "open",
      simulated: true, sourceLabel: "SEEDED / SIMULATED", updatedAt: new Date(),
    };
    if (listing.side === "demand") {
      await db.insert(listingsNeeds).values(values).onConflictDoUpdate({
        target: listingsNeeds.id,
        set: { title: values.title, category: values.category, description: values.description, keywords: values.keywords, unitPaise: values.unitPaise, location: values.location, remote: values.remote, language: values.language, status: "open", simulated: true, sourceLabel: values.sourceLabel, updatedAt: new Date() },
      });
    } else {
      await db.insert(listingsOffers).values(values).onConflictDoUpdate({
        target: listingsOffers.id,
        set: { title: values.title, category: values.category, description: values.description, keywords: values.keywords, unitPaise: values.unitPaise, location: values.location, remote: values.remote, language: values.language, status: "open", simulated: true, sourceLabel: values.sourceLabel, updatedAt: new Date() },
      });
    }
  }

  // Guard seed events, recorded once.
  const existingGuard = await db.select().from(guardEvents).limit(1);
  if (existingGuard.length === 0) {
    const shree = DEMO_QUOTES[2];
    const freightVerdict = screenQuote(shree, DEMO.ceilingPaise);
    const injectionVerdict = screenSupplierMessage(INJECTION_MESSAGE);
    await db.insert(guardEvents).values([
      {
        type: freightVerdict.type ?? "hidden_freight",
        supplierId: supplierIds.get("shree-packaging")!,
        detail: freightVerdict.reason, blocked: true, simulated: true,
      },
      {
        type: injectionVerdict.type ?? "prompt_injection",
        supplierId: supplierIds.get("shree-packaging")!,
        detail: injectionVerdict.reason, blocked: true, simulated: true,
      },
    ]);
    await db.insert(auditLog).values([
      {
        event: "network.simulated_seeded", actor: "system",
        detail: "Simulated supplier network seeded (PackPro, JarWala, Shree Packaging). No real suppliers contacted.",
        simulated: true,
      },
      {
        event: "guard.hidden_freight_blocked", actor: "guard",
        detail: freightVerdict.reason, simulated: true,
      },
      {
        event: "guard.injection_blocked", actor: "guard",
        detail: injectionVerdict.reason, simulated: true,
      },
    ]);
  }

}

// CLI entry (`npm run db:seed`) only; importing this module (auto-init)
// must not run the seed as a side effect.
const isMain =
  !!process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  seedDatabase()
    .then(() => {
      console.log("Seed complete: simulated suppliers, quotes, 5-founder pool, guard events, browser proofs.");
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
