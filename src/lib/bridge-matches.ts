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
}

const tokens = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2))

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
    })
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, 3)
}

export const SEEDED_MATCHES_NOTE = 'Seeded/simulated counterparties across trades, shown to prove the bridge. No real people, no one contacted. Live matches begin when real owners join both sides.'
