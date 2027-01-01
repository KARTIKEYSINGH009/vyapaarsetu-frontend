import { SEEDED_LISTINGS } from './bridge-matches'

export type JudgeKnowledge = {
  business: string
  item: string
  quantity: number | null
  ceilingPaise: number | null
  location: string
  language: string
  businessType: string
  aim: string
  products: string
  customers: string
  focus: string
  category: string
  feeModel: string
  margin: string
  goalTarget: string
}

export const EMPTY_KNOWLEDGE: JudgeKnowledge = {
  business: '', item: '', quantity: null, ceilingPaise: null, location: '', language: 'en', businessType: '', aim: '', products: '', customers: '', focus: '', category: '', feeModel: '', margin: '', goalTarget: '',
}

const clean = (s: string) => s.replace(/\s+/g, ' ').trim().replace(/[.;]+$/, '')

export function parseJudgeStory(text: string): JudgeKnowledge {
  const raw = text.trim()
  if (!raw) return { ...EMPTY_KNOWLEDGE }
  const firstLine = clean(raw.split(/\n+/).map((s) => s.trim()).filter(Boolean)[0] || '')
  const bizMatch = raw.match(/\bI (?:make|sell|run|own|operate)\s+([^.,;\n]+)/i)
  const business = bizMatch ? clean(bizMatch[1]) : firstLine.slice(0, 180)

  const qtyNear = raw.match(/([\d,]{1,9})\s*(?:glass\s+)?(jars?|units?|pieces?|bottles?|boxes|labels?|dabbas?|kg|litres?|liters?|metres?|meters?|rolls?|sheets?|जार|डिब्बे|इकाई|मीटर|किलो|लीटर)(?=\s|[,.;]|$)/i)
  const quantity = qtyNear ? parseInt(qtyNear[1].replace(/,/g, ''), 10) : null

  const ceilMatch =
    raw.match(/(?:under|below|maximum|max|up to|at most|से नीचे|अधिकतम)\s*(?:₹|rs\.?|inr)?\s*([\d]+(?:\.\d{1,2})?)/i) ||
    raw.match(/(?:₹|rs\.?|inr)\s*([\d]+(?:\.\d{1,2})?)\s*(?:each|per|प्रति|\/)/i) ||
    raw.match(/([\d]+(?:\.\d{1,2})?)\s*(?:rupaye|रुपये)\s*(?:se neeche|each|per)?/i)
  const ceilingPaise = ceilMatch ? Math.round(parseFloat(ceilMatch[1]) * 100) : null

  let item = ''
  const itemMatch = raw.match(/\b(?:need|want|buy|order|require)\s+(?:[\d,]+\s+)?([^.,;\n]+)/i)
  if (itemMatch) {
    item = clean(itemMatch[1]
      .replace(/\s+(under|below|at|for|max|maximum|up to)\b.*$/i, '')
      .replace(/^(?:some|a|an)\s+/i, '')
      .replace(/^(?:metres?|meters?|units?|pieces?|kg|litres?|liters?|rolls?|sheets?)\s+(?:of\s+)?/i, ''))
    if (/^(?:to|that|help)\b/i.test(item)) item = ''
  }
  if (!item) {
    // Hindi order: मुझे 500 मीटर सूती कपड़ा चाहिए
    const hiItem = raw.match(/[\d,]+\s*(?:मीटर|किलो|लीटर|इकाई|डिब्बे|जार)\s+([^.,;\n]+?)\s*चाहिए/)
    if (hiItem) item = clean(hiItem[1].replace(/\s*(?:₹|rs\.?|[\d]+\s*रुपये).*$/i, ''))
  }
  if (!item && qtyNear) item = qtyNear[2]

  const locMatch = raw.match(/\b(?:based in|located in|from|in)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)(?:,|\.|$)/)
  const location = locMatch && !/^(?:Demand|Packaging|Raw|Transaction|Regional)$/.test(locMatch[1]) ? locMatch[1] : ''
  const language = /[\u0A80-\u0AFF]/.test(raw) ? 'gu' : /[\u0900-\u097F]/.test(raw) ? 'hi' : /[\u0B80-\u0BFF]/.test(raw) ? 'ta' : /[\u0C00-\u0C7F]/.test(raw) ? 'te' : /[\u0980-\u09FF]/.test(raw) ? 'bn' : 'en'
  return {
    business,
    item,
    quantity: quantity && quantity > 0 ? quantity : null,
    ceilingPaise: ceilingPaise && ceilingPaise > 0 ? ceilingPaise : null,
    location,
    language,
    businessType: '', aim: '', products: '', customers: '', focus: '', category: '', feeModel: '', margin: '', goalTarget: '',
  }
}

export const isProcurementRole = (role: string) => role === 'Manufacturer' || role === 'Trader / distributor'

export function missingKnowledge(k: JudgeKnowledge, ownerName: string): string[] {
  const missing: string[] = []
  if (!ownerName.trim()) missing.push('your name')
  if (!k.businessType.trim()) missing.push('your role')
  if (!k.aim.trim()) missing.push('your aim')
  if (!k.business.trim()) missing.push('your business story')
  if (!k.location.trim()) missing.push('location')
  if (!k.focus.trim()) missing.push('team focus')
  if (k.businessType === 'Service provider') {
    if (!k.products.trim()) missing.push('service you offer')
    if (!k.customers.trim()) missing.push('your customers')
    if (!k.item.trim()) missing.push('current need / goal')
  } else if (k.businessType === 'Marketplace') {
    if (!k.category.trim()) missing.push('marketplace category')
    if (!k.feeModel.trim()) missing.push('fee model')
    if (!k.customers.trim()) missing.push('buyers / sellers you serve')
  } else if (k.businessType === 'Seller') {
    if (!k.products.trim()) missing.push('products you sell')
    if (!k.customers.trim()) missing.push('your customers')
    if (!k.margin.trim()) missing.push('target margin')
  } else if (isProcurementRole(k.businessType)) {
    if (!k.item.trim()) missing.push('item needed')
    if (!k.quantity || k.quantity < 1) missing.push('quantity')
    if (!k.ceilingPaise || k.ceilingPaise < 1) missing.push('maximum price per unit')
  }
  return missing
}

export function missingEssentials(k: JudgeKnowledge): string[] {
  // Step-5 only: role-specific essentials, never quantity/ceiling for service/marketplace/seller.
  return missingKnowledge({ ...k, aim: k.aim || 'x', business: k.business || 'x', focus: k.focus || 'x' }, 'x')
}

export type SeededQuote = {
  supplier: string
  landedPaise: number
  claimedLandedPaise: number | null
  blocked: boolean
  pooledOnly: boolean
  simulated: true
  region: string
}

/**
 * Quotes come only from a stated seeded listing or the explicit canonical
 * jars example. Nothing is ratio-cloned from the owner's ceiling: an
 * unseeded trade returns no quote, honestly.
 */
export function seededQuotesFor(item: string, ceilingPaise: number): SeededQuote[] {
  if (!item.trim() || ceilingPaise <= 0) return []
  if (/\bjars?\b|जार/i.test(item)) {
    return [
      { supplier: 'PackPro (SIMULATED)', landedPaise: 1390, claimedLandedPaise: 1390, blocked: 1390 > ceilingPaise, pooledOnly: true, simulated: true, region: 'Indore' },
      { supplier: 'JarWala (SIMULATED)', landedPaise: 1460, claimedLandedPaise: 1460, blocked: 1460 > ceilingPaise, pooledOnly: false, simulated: true, region: 'Bhopal' },
      { supplier: 'Shree Packaging (SIMULATED)', landedPaise: 1540, claimedLandedPaise: 1445, blocked: 1540 > ceilingPaise, pooledOnly: false, simulated: true, region: 'Ujjain' },
    ]
  }
  const wanted = new Set(item.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2))
  return SEEDED_LISTINGS
    .filter((l) => l.side === 'supply' && l.unitPaise !== null && l.unitPaise <= ceilingPaise && l.keywords.some((k) => wanted.has(k)))
    .map((l) => ({
      supplier: `${l.ownerName} (SIMULATED)`,
      landedPaise: l.unitPaise as number,
      claimedLandedPaise: l.unitPaise,
      blocked: false,
      pooledOnly: false,
      simulated: true as const,
      region: l.location,
    }))
}

export const ROLES = ['Marketplace', 'Manufacturer', 'Seller', 'Trader / distributor', 'Service provider'] as const
export const ROLE_FOCUS: Record<string, string[]> = {
  Marketplace: ['Bring more buyers', 'Bring more suppliers', 'Match buyers and suppliers', 'Verify prices and trust'],
  Manufacturer: ['Cheaper raw material', 'Steady production', 'Less wastage', 'More orders'],
  Seller: ['More customers', 'Better margins', 'Never run out of stock', 'Faster delivery'],
  'Trader / distributor': ['Better buying rates', 'Faster stock movement', 'Reliable suppliers', 'Wider reach'],
  'Service provider': ['More bookings', 'Repeat customers', 'Save time on follow-ups', 'Clear payments'],
}
export function inferRole(text: string): string {
  const t = text.toLowerCase()
  if (/marketplace|platform|demand-pooling|aggregat/.test(t)) return 'Marketplace'
  if (/manufactur|factory|produce|garment|banati|banata|बनाती|बनाता/.test(t)) return 'Manufacturer'
  if (/distribut|wholesale|trader|supplier network/.test(t)) return 'Trader / distributor'
  if (/service|salon|repair|consult|agency|tailor|stitch|tuition|classes|creator|reels|ai agents|freelanc|clinic|coaching/.test(t)) return 'Service provider'
  if (/sell|shop|store|kirana|retail|saree/.test(t)) return 'Seller'
  return ''
}
