import type { JudgeKnowledge } from './judge-knowledge'

/**
 * Business Bridge seeded matches. SEEDED / SIMULATED catalog only: these are
 * illustrative counterparties across trades, never real people, never
 * contacted. One match row reads from both sides: the supplier view and the
 * customer view describe the same bridge.
 * Hard filters first (opposite side, category overlap, place or remote,
 * budget when both sides state one), then a weighted score with reasons.
 * Deterministic code only; no LLM invents a match or a number.
 */
export type BridgeSide = 'supply' | 'demand'
export type BridgeListing = {
  id: string
  workspaceId: string | null
  side: BridgeSide
  ownerName: string
  title: string
  category: string
  description: string
  keywords: string[]
  quantity: number | null
  minQuantity: number | null
  unit: string
  unitPaise: number | null
  location: string
  remote: boolean
  language: string
  simulated: boolean
  status: string
}

export type SeededCounterparty = {
  id: string
  name: string
  side: 'supply' | 'demand'
  trade: string
  offersOrNeeds: string
  keywords: string[]
  location: string
  remote: boolean
  unitPaise: number | null
  language: string
}

export const SEEDED_CATALOG: SeededCounterparty[] = [
  { id: 'seed-fabric-supplier', name: 'Seeded fabric wholesaler', side: 'supply', trade: 'Textiles', offersOrNeeds: 'Cotton fabric by the metre', keywords: ['fabric', 'cotton', 'kapda', 'textile', 'cloth'], location: 'Indore', remote: false, unitPaise: 11120, language: 'hi' },
  { id: 'seed-tailor-demand', name: 'Seeded tailoring shops', side: 'demand', trade: 'Tailoring', offersOrNeeds: 'Need cotton fabric and stitched-clothes customers', keywords: ['fabric', 'cotton', 'tailor', 'stitched', 'clothes'], location: 'Indore', remote: false, unitPaise: 12000, language: 'hi' },
  { id: 'seed-kirana-wholesale', name: 'Seeded kirana wholesaler', side: 'supply', trade: 'Grocery wholesale', offersOrNeeds: 'Daily stock for kirana shops', keywords: ['kirana', 'grocery', 'stock', 'daily'], location: 'Bhopal', remote: false, unitPaise: null, language: 'hi' },
  { id: 'seed-kirana-demand', name: 'Seeded kirana shops', side: 'demand', trade: 'Kirana', offersOrNeeds: 'Need reliable daily stock', keywords: ['kirana', 'grocery', 'stock'], location: 'Bhopal', remote: false, unitPaise: null, language: 'hi' },
  { id: 'seed-smb-clients', name: 'Seeded small business owners', side: 'demand', trade: 'Small business services', offersOrNeeds: 'Need AI agents and automation help', keywords: ['ai', 'agents', 'automation', 'small', 'business', 'customers', 'clients'], location: 'Bhopal', remote: true, unitPaise: null, language: 'en' },
  { id: 'seed-service-supply', name: 'Seeded service providers', side: 'supply', trade: 'Services', offersOrNeeds: 'Offer automation and digital services', keywords: ['ai', 'agents', 'automation', 'service', 'digital'], location: 'Remote', remote: true, unitPaise: null, language: 'en' },
  { id: 'seed-saree-buyers', name: 'Seeded saree buyers', side: 'demand', trade: 'Apparel retail', offersOrNeeds: 'Want sarees for festive retail', keywords: ['saree', 'sarees', 'apparel', 'clothes'], location: 'Surat', remote: false, unitPaise: null, language: 'hi' },
  { id: 'seed-saree-supply', name: 'Seeded saree makers', side: 'supply', trade: 'Apparel', offersOrNeeds: 'Make and supply sarees', keywords: ['saree', 'sarees', 'apparel'], location: 'Surat', remote: false, unitPaise: null, language: 'hi' },
  { id: 'seed-marketplace-sellers', name: 'Seeded marketplace sellers', side: 'supply', trade: 'Marketplace', offersOrNeeds: 'Sellers ready to list', keywords: ['marketplace', 'sellers', 'buyers', 'listing'], location: 'Remote', remote: true, unitPaise: null, language: 'en' },
  { id: 'seed-marketplace-buyers', name: 'Seeded marketplace buyers', side: 'demand', trade: 'Marketplace', offersOrNeeds: 'Buyers looking for listed goods', keywords: ['marketplace', 'buyers', 'sellers'], location: 'Remote', remote: true, unitPaise: null, language: 'en' },
  { id: 'seed-repair-demand', name: 'Seeded households needing repair', side: 'demand', trade: 'Repair', offersOrNeeds: 'Need appliance repair at home', keywords: ['repair', 'appliance', 'service'], location: 'Bhopal', remote: false, unitPaise: null, language: 'hi' },
  { id: 'seed-tuition-demand', name: 'Seeded parents seeking tuition', side: 'demand', trade: 'Tuition', offersOrNeeds: 'Want tuition for school children', keywords: ['tuition', 'teaching', 'students', 'classes'], location: 'Indore', remote: true, unitPaise: null, language: 'hi' },
]

export type BridgeMatch = {
  id: string
  seeded: true
  counterparty: string
  trade: string
  score: number
  reasons: string[]
  supplierView: string
  customerView: string
  nextStep: string
  side: BridgeSide
  unitPaise: number | null
  location: string
}

const SYNONYMS: Record<string, string[]> = {
  'कपड़ा': ['fabric', 'kapda'], kapda: ['fabric', 'कपड़ा'], fabric: ['kapda', 'कपड़ा'],
  'ग्राहक': ['customer', 'customers'], customer: ['ग्राहक'], customers: ['ग्राहक'],
  'आपूर्तिकर्ता': ['supplier', 'suppliers'], supplier: ['आपूर्तिकर्ता'], suppliers: ['आपूर्तिकर्ता'],
  metre: ['meter', 'मीटर'], meter: ['metre', 'मीटर'], 'मीटर': ['metre', 'meter'],
  kilogram: ['kg'], kg: ['kilogram'],
}
const STOPWORDS = new Set(['the','and','for','with','need','needs','want','wants','find','more','business','service','services','customer','customers','supplier','suppliers','partner','partners','चाहिए','मुझे','हम'])
const tokens = (s: string) => {
  const base = s.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((t) => t.length > 2 && !STOPWORDS.has(t))
  return new Set(base.flatMap((t) => [t, ...(SYNONYMS[t] ?? [])]))
}

export function bridgeMatches(k: JudgeKnowledge, ownerName: string): BridgeMatch[] {
  const ownerText = [k.business, k.products, k.category, k.customers, k.item, k.focus].join(' ')
  const ownerTokens = tokens(ownerText)
  const ownerHasSupply = Boolean((k.products || k.category).trim())
  const ownerHasDemand = Boolean(k.item.trim() || k.customers.trim())
  const matches: BridgeMatch[] = []

  for (const c of SEEDED_CATALOG) {
    // Hard filter: opposite side of something the owner actually stated.
    const opposite = (c.side === 'demand' && ownerHasSupply) || (c.side === 'supply' && ownerHasDemand)
    if (!opposite) continue
    // Hard filter: real category overlap, never a guessed match.
    const overlap = c.keywords.filter((w) => ownerTokens.has(w))
    if (!overlap.length) continue
    // Hard filter: same place, or the seeded side works remotely.
    const samePlace = Boolean(k.location.trim()) && c.location.toLowerCase() === k.location.trim().toLowerCase()
    if (!samePlace && !c.remote) continue
    // Hard filter: budget, only when both sides state one.
    if (c.side === 'supply' && c.unitPaise !== null && k.ceilingPaise && c.unitPaise > k.ceilingPaise) continue

    let score = 0
    const reasons: string[] = []
    const categoryPoints = Math.min(40, overlap.length * 16)
    score += categoryPoints
    reasons.push(`Category overlap: ${overlap.join(', ')} (+${categoryPoints})`)
    if (samePlace) { score += 25; reasons.push(`Same place: ${c.location} (+25)`) }
    else { score += 12; reasons.push('Works remotely (+12)') }
    if (c.side === 'supply' && c.unitPaise !== null && k.ceilingPaise) {
      score += 20; reasons.push('Seeded price inside your stated ceiling (+20)')
    } else if (c.unitPaise === null) {
      score += 8; reasons.push('No price stated yet, team asks before quoting (+8)')
    }
    if (k.language && c.language === k.language) { score += 15; reasons.push('Same language (+15)') }

    const ownerOffer = (k.products || k.category || k.business || 'your offer').trim()
    const ownerNeed = (k.item || `reach ${k.customers}`).trim()
    matches.push({
      id: c.id,
      seeded: true,
      counterparty: c.name,
      trade: c.trade,
      score,
      reasons,
      supplierView: c.side === 'demand'
        ? `${ownerName} supplies ${ownerOffer}; ${c.name.toLowerCase()} are the demand side.`
        : `${c.name} supply ${c.offersOrNeeds.toLowerCase()}; ${ownerName} is the demand side.`,
      customerView: c.side === 'demand'
        ? `${c.name} need ${c.offersOrNeeds.toLowerCase()}; ${ownerName} can serve them.`
        : `${ownerName} needs ${ownerNeed}; ${c.name.toLowerCase()} can supply it.`,
      nextStep: 'Seeded example only. Pico can draft an introduction for your yes; nothing is sent.',
      side: c.side,
      unitPaise: c.unitPaise,
      location: c.location,
    })
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, 3)
}

export const SEEDED_MATCHES_NOTE = 'Seeded/simulated counterparties across trades, shown to prove the bridge. No real people, no one contacted. Live matches begin when real owners join both sides.'


export const SEEDED_LISTINGS: BridgeListing[] = SEEDED_CATALOG.map((c) => ({
  id: c.id,
  workspaceId: null,
  side: c.side,
  ownerName: c.name,
  title: c.offersOrNeeds,
  category: c.trade,
  description: `${c.offersOrNeeds}. Seeded/simulated counterparty for the Business Bridge demo; not a real person and never contacted.`,
  keywords: c.keywords,
  quantity: null,
  minQuantity: null,
  unit: c.id === 'seed-fabric-supplier' || c.id === 'seed-tailor-demand' ? 'metre' : 'unit',
  unitPaise: c.unitPaise,
  location: c.location,
  remote: c.remote,
  language: c.language,
  simulated: true,
  status: 'open',
}))

export type ListingMatch = {
  id: string
  needListingId: string
  offerListingId: string
  score: number
  reasons: string[]
  simulated: boolean
  supplierView: string
  customerView: string
  counterparty: BridgeListing
}

const norm = (s: string) => ({ metre:'meter', 'मीटर':'meter', kilogram:'kg', kilograms:'kg', piece:'unit', pieces:'unit', pcs:'unit' } as Record<string,string>)[s.trim().toLowerCase()] ?? s.trim().toLowerCase()
const listingTokens = (l: BridgeListing) => new Set([
  ...l.keywords.map(norm),
  ...tokens(`${l.category} ${l.title} ${l.description}`),
])

/**
 * Two-sided Business Bridge matching. Hard filters first, then weighted
 * score with printed reasons. A match is one row readable from both sides:
 * supplier view for the demand owner, customer view for the supply owner.
 * No category overlap, wrong side, incompatible place/unit/quantity/price
 * means no match. Unknown facts never become invented partners or quotes.
 */
export function matchListings(source: BridgeListing, candidates: BridgeListing[]): ListingMatch[] {
  if (source.status !== 'open') return []
  const sourceTokens = listingTokens(source)
  const out: ListingMatch[] = []
  for (const c of candidates) {
    if (c.id === source.id || c.status !== 'open' || c.side === source.side) continue
    if (source.workspaceId && c.workspaceId && source.workspaceId === c.workspaceId) continue
    const overlap = [...listingTokens(c)].filter((w) => sourceTokens.has(w))
    if (!overlap.length) continue
    const samePlace = Boolean(norm(source.location)) && norm(source.location) === norm(c.location)
    if (!samePlace && !source.remote && !c.remote) continue
    if (source.unit && c.unit && norm(source.unit) !== norm(c.unit)) continue
    const need = source.side === 'demand' ? source : c
    const offer = source.side === 'supply' ? source : c
    if (need.quantity !== null && offer.minQuantity !== null && need.quantity < offer.minQuantity) continue
    if (offer.quantity !== null && need.quantity !== null && offer.quantity < need.quantity) continue
    if (need.unitPaise !== null && offer.unitPaise !== null && offer.unitPaise > need.unitPaise) continue

    let score = 0
    const reasons: string[] = []
    const categoryPoints = Math.min(40, overlap.length * 16)
    score += categoryPoints
    reasons.push(`Category overlap: ${overlap.slice(0, 4).join(', ')} (+${categoryPoints})`)
    if (samePlace) { score += 25; reasons.push(`Same place: ${c.location} (+25)`) }
    else { score += 12; reasons.push('Remote bridge possible (+12)') }
    if (need.unitPaise !== null && offer.unitPaise !== null) {
      score += 20; reasons.push('Stated price inside stated ceiling (+20)')
    } else {
      score += 8; reasons.push('Price not stated on both sides, team asks before quoting (+8)')
    }
    if (source.language && c.language && norm(source.language) === norm(c.language)) {
      score += 15; reasons.push('Same language (+15)')
    }
    if (need.quantity !== null && (offer.quantity !== null || offer.minQuantity !== null)) {
      reasons.push('Quantity fits stated limits')
    }
    out.push({
      id: `${need.id}__${offer.id}`,
      needListingId: need.id,
      offerListingId: offer.id,
      score,
      reasons,
      simulated: source.simulated || c.simulated,
      supplierView: `${offer.ownerName} can supply ${offer.title.toLowerCase()} to ${need.ownerName}.`,
      customerView: `${need.ownerName} needs ${need.title.toLowerCase()}; ${offer.ownerName} is a potential supplier/customer bridge.`,
      counterparty: c,
    })
  }
  return out.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}

export function seededPricedSupply(itemLabel: string, ceilingPaise: number): BridgeListing | null {
  const wanted = tokens(itemLabel)
  const found = SEEDED_LISTINGS.filter((l) =>
    l.side === 'supply' && l.unitPaise !== null && l.unitPaise <= ceilingPaise &&
    l.keywords.some((k) => wanted.has(norm(k))),
  ).sort((a, b) => (a.unitPaise ?? 0) - (b.unitPaise ?? 0))
  return found[0] ?? null
}

export const JOB_BACKOFF_SECONDS = [30, 120, 600] as const
export function nextJobDelaySeconds(attempt: number): number | null {
  return JOB_BACKOFF_SECONDS[attempt] ?? null
}
export function jobIdempotencyKey(type: string, workspaceId: string, listingId: string): string {
  return `${type}:${workspaceId}:${listingId}`
}
