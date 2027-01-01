import crypto from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, lt, lte, or } from "drizzle-orm";
import { backgroundJobs, bridgeMatches, getDb, listingsNeeds, listingsOffers } from "@/db";
import { jobIdempotencyKey, matchListings, nextJobDelaySeconds, type BridgeListing, type ListingMatch } from "./bridge-matches";

type NeedRow = typeof listingsNeeds.$inferSelect;
type OfferRow = typeof listingsOffers.$inferSelect;

export const needToListing = (r: NeedRow): BridgeListing => ({
  id: r.id, workspaceId: r.workspaceId, side: "demand", ownerName: r.ownerName, title: r.title,
  category: r.category, description: r.description, keywords: r.keywords ?? [], quantity: r.quantity,
  minQuantity: r.minQuantity, unit: r.unit, unitPaise: r.unitPaise, location: r.location,
  remote: r.remote, language: r.language, simulated: r.simulated, status: r.status,
});
export const offerToListing = (r: OfferRow): BridgeListing => ({
  id: r.id, workspaceId: r.workspaceId, side: "supply", ownerName: r.ownerName, title: r.title,
  category: r.category, description: r.description, keywords: r.keywords ?? [], quantity: r.quantity,
  minQuantity: r.minQuantity, unit: r.unit, unitPaise: r.unitPaise, location: r.location,
  remote: r.remote, language: r.language, simulated: r.simulated, status: r.status,
});

export async function visibleListings(workspaceId: string) {
  const db = getDb();
  const [needs, offers] = await Promise.all([
    db.select().from(listingsNeeds).where(or(eq(listingsNeeds.workspaceId, workspaceId), isNull(listingsNeeds.workspaceId))).orderBy(desc(listingsNeeds.createdAt)).limit(200),
    db.select().from(listingsOffers).where(or(eq(listingsOffers.workspaceId, workspaceId), isNull(listingsOffers.workspaceId))).orderBy(desc(listingsOffers.createdAt)).limit(200),
  ]);
  return { needs: needs.map(needToListing), offers: offers.map(offerToListing), needRows: needs, offerRows: offers };
}

export async function findVisibleListing(workspaceId: string, listingId: string): Promise<BridgeListing | null> {
  const { needs, offers } = await visibleListings(workspaceId);
  return [...needs, ...offers].find((l) => l.id === listingId) ?? null;
}

async function persistMatches(matches: ListingMatch[]) {
  const db = getDb();
  for (const m of matches) {
    await db.insert(bridgeMatches).values({
      id: `bmatch-${crypto.randomUUID()}`, needListingId: m.needListingId, offerListingId: m.offerListingId,
      score: m.score, reasons: m.reasons, supplierView: m.supplierView, customerView: m.customerView,
      status: "suggested", simulated: m.simulated,
    }).onConflictDoUpdate({
      target: [bridgeMatches.needListingId, bridgeMatches.offerListingId],
      set: { score: m.score, reasons: m.reasons, supplierView: m.supplierView, customerView: m.customerView, simulated: m.simulated, updatedAt: new Date() },
    });
  }
}

export async function runMatchForListing(workspaceId: string, listingId: string): Promise<ListingMatch[]> {
  const db=getDb();
  const [needRows,offerRows]=await Promise.all([
    db.select().from(listingsNeeds).where(eq(listingsNeeds.status,"open")).orderBy(desc(listingsNeeds.createdAt)).limit(500),
    db.select().from(listingsOffers).where(eq(listingsOffers.status,"open")).orderBy(desc(listingsOffers.createdAt)).limit(500)]);
  const needs=needRows.map(needToListing), offers=offerRows.map(offerToListing);
  const source = [...needs, ...offers].find((l) => l.id === listingId && (l.workspaceId===workspaceId || l.workspaceId===null));
  if (!source) throw new Error("Listing not found in this workspace or seeded catalog.");
  const rawCandidates = source.side === "demand" ? offers : needs;
  const candidates = rawCandidates.map(c=>c.workspaceId && c.workspaceId!==workspaceId && !c.simulated ? {...c,workspaceId:null,ownerName:"Business owner",title:c.category,description:"Details shared after both sides approve an introduction.",unitPaise:null,location:c.location.split(",").slice(-1)[0]?.trim() || "India"} : c);
  const matches = matchListings(source, candidates);
  // Only the owning workspace may clear stale matches. Seeded listings are
  // shared, so one tenant must never delete another tenant's matches.
  if (source.workspaceId === workspaceId) {
    await db.delete(bridgeMatches).where(source.side==="demand" ? eq(bridgeMatches.needListingId,listingId) : eq(bridgeMatches.offerListingId,listingId));
  }
  await persistMatches(matches);
  return matches;
}

export async function enqueueMatchJob(workspaceId: string, listingId: string) {
  const db = getDb();
  const epoch = new Date().toISOString().slice(0,13); const key = jobIdempotencyKey("match_sweep", workspaceId, `${listingId}:${epoch}`);
  const [inserted] = await db.insert(backgroundJobs).values({
    id: `job-${crypto.randomUUID()}`, workspaceId, jobType: "match_sweep", idempotencyKey: key,
    payload: { listingId }, status: "queued", attempts: 0, maxAttempts: 3, runAfter: new Date(),
  }).onConflictDoNothing({ target: backgroundJobs.idempotencyKey }).returning();
  if (inserted) return { job: inserted, enqueued: true };
  const [existing] = await db.select().from(backgroundJobs).where(eq(backgroundJobs.idempotencyKey, key)).limit(1);
  return { job: existing, enqueued: false };
}

/**
 * Synchronous job execution for today: the job row, idempotency, atomic
 * claim, attempts and backoff are real; no external worker is claimed.
 * A later cron/worker can call runDueJobsForWorkspace unchanged.
 */
export async function runJobById(workspaceId: string, jobId: string) {
  const db = getDb();
  const [claimed] = await db.update(backgroundJobs)
    .set({ status: "running", updatedAt: new Date() })
    .where(and(
      eq(backgroundJobs.id, jobId), eq(backgroundJobs.workspaceId, workspaceId),
      or(and(inArray(backgroundJobs.status, ["queued", "failed"]), lte(backgroundJobs.runAfter, new Date())), and(eq(backgroundJobs.status,"running"), lt(backgroundJobs.updatedAt, new Date(Date.now()-5*60*1000)))),
    )).returning();
  if (!claimed) {
    const [existing] = await db.select().from(backgroundJobs)
      .where(and(eq(backgroundJobs.id, jobId), eq(backgroundJobs.workspaceId, workspaceId))).limit(1);
    return { job: existing ?? null, matches: [] as ListingMatch[], ran: false };
  }
  const attempt = claimed.attempts + 1;
  try {
    if (claimed.jobType !== "match_sweep") throw new Error(`Unknown job type ${claimed.jobType}.`);
    const listingId = String((claimed.payload as any)?.listingId ?? "");
    const matches = await runMatchForListing(workspaceId, listingId);
    const [job] = await db.update(backgroundJobs)
      .set({ status: "succeeded", attempts: attempt, lastError: null, updatedAt: new Date() })
      .where(eq(backgroundJobs.id, claimed.id)).returning();
    return { job, matches, ran: true };
  } catch (err) {
    const delay = nextJobDelaySeconds(attempt - 1);
    const dead = attempt >= claimed.maxAttempts || delay === null;
    const [job] = await db.update(backgroundJobs).set({
      status: dead ? "dead" : "failed", attempts: attempt,
      lastError: err instanceof Error ? err.message.slice(0, 240) : "Unknown job error",
      runAfter: new Date(Date.now() + (delay ?? 600) * 1000), updatedAt: new Date(),
    }).where(eq(backgroundJobs.id, claimed.id)).returning();
    return { job, matches: [] as ListingMatch[], ran: true };
  }
}

export async function enqueueAndRunMatch(workspaceId: string, listingId: string) {
  const { job, enqueued } = await enqueueMatchJob(workspaceId, listingId);
  if (!job) throw new Error("Could not enqueue match job.");
  if (job.status === "succeeded") {
    const db=getDb();
    const [reset]=await db.update(backgroundJobs).set({status:"queued",attempts:0,runAfter:new Date(),updatedAt:new Date()}).where(eq(backgroundJobs.id,job.id)).returning();
    const result = await runJobById(workspaceId, reset.id);
    return { ...result, enqueued };
  }
  const result = await runJobById(workspaceId, job.id);
  return { ...result, enqueued };
}

export async function persistedMatchesForListing(workspaceId: string, listingId: string) {
  const rows = await persistedMatches(workspaceId);
  return rows.filter((m) => m.needListingId === listingId || m.offerListingId === listingId);
}

export async function persistedMatches(workspaceId: string) {
  const db = getDb();
  const { needs: visibleNeeds, offers: visibleOffers } = await visibleListings(workspaceId);
  const ownNeedIds = visibleNeeds.filter((l) => l.workspaceId === workspaceId).map((l) => l.id);
  const ownOfferIds = visibleOffers.filter((l) => l.workspaceId === workspaceId).map((l) => l.id);
  if (!ownNeedIds.length && !ownOfferIds.length) return [];
  const ownership = [
    ...(ownNeedIds.length ? [inArray(bridgeMatches.needListingId, ownNeedIds)] : []),
    ...(ownOfferIds.length ? [inArray(bridgeMatches.offerListingId, ownOfferIds)] : []),
  ];
  const rows = await db.select().from(bridgeMatches)
    .where(ownership.length === 1 ? ownership[0] : or(...ownership))
    .orderBy(desc(bridgeMatches.score)).limit(200);
  const needIds = [...new Set(rows.map((r) => r.needListingId))];
  const offerIds = [...new Set(rows.map((r) => r.offerListingId))];
  const [needRows, offerRows] = await Promise.all([
    needIds.length ? db.select().from(listingsNeeds).where(inArray(listingsNeeds.id, needIds)) : [],
    offerIds.length ? db.select().from(listingsOffers).where(inArray(listingsOffers.id, offerIds)) : [],
  ]);
  const redact = (listing: BridgeListing): BridgeListing =>
    listing.workspaceId && listing.workspaceId !== workspaceId && !listing.simulated
      ? {
          ...listing,
          workspaceId: null,
          ownerName: "Business owner",
          title: listing.category,
          description: "Details shared after both sides approve an introduction.",
          unitPaise: null,
          location: listing.location.split(",").slice(-1)[0]?.trim() || "India",
        }
      : listing;
  const needById = new Map(needRows.map((r) => [r.id, redact(needToListing(r))]));
  const offerById = new Map(offerRows.map((r) => [r.id, redact(offerToListing(r))]));
  return rows
    .filter((r) => needById.has(r.needListingId) && offerById.has(r.offerListingId))
    .map((r) => {
      const need = needById.get(r.needListingId)!;
      const offer = offerById.get(r.offerListingId)!;
      return {
        id: r.id, needListingId: r.needListingId, offerListingId: r.offerListingId, score: r.score,
        reasons: r.reasons,
        supplierView: `${offer.ownerName} can supply ${offer.title.toLowerCase()} to ${need.ownerName}.`,
        customerView: `${need.ownerName} needs ${need.title.toLowerCase()}; ${offer.ownerName} is a potential bridge match.`,
        status: r.status, simulated: r.simulated, need, offer,
      };
    });
}

export async function dueJobsForWorkspace(workspaceId: string, limit = 10) {
  return getDb().select().from(backgroundJobs)
    .where(and(eq(backgroundJobs.workspaceId, workspaceId), inArray(backgroundJobs.status, ["queued", "failed"]), lte(backgroundJobs.runAfter, new Date())))
    .orderBy(asc(backgroundJobs.runAfter)).limit(limit);
}
