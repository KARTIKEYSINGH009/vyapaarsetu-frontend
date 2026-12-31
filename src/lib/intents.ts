import type { JudgeKnowledge } from './judge-knowledge'
import { isProcurementRole } from './judge-knowledge'

export type Intent = { side: 'supply' | 'demand'; what: string; detail: string; status: 'ready' | 'needs_input' }
export type MemoryFact = { key: string; value: string; origin: 'you_told_us' | 'not_told_yet' }
export type AgentJob = { agent: string; job: string; status: 'ready' | 'needs_input' | 'waiting_your_yes' }

/** Generic Supply/Demand intents for any business. No live matches are
 *  invented: matches stay needs_input until real people are onboarded. */
export function deriveIntents(k: JudgeKnowledge): Intent[] {
  const intents: Intent[] = []
  const supplyWhat = k.businessType === 'Marketplace' ? k.category : k.products
  if (supplyWhat.trim()) intents.push({ side: 'supply', what: supplyWhat, detail: k.businessType === 'Marketplace' ? `Fee model: ${k.feeModel || 'not told yet'}` : `For ${k.customers || 'customers not told yet'} in ${k.location}`, status: k.customers.trim() || k.feeModel.trim() ? 'ready' : 'needs_input' })
  if (isProcurementRole(k.businessType)) {
    intents.push({ side: 'demand', what: k.item, detail: `${k.quantity?.toLocaleString('en-IN') ?? '?'} units, max ${k.ceilingPaise ? '₹' + (k.ceilingPaise / 100).toFixed(2) : '?'} each, ${k.location}`, status: k.item && k.quantity && k.ceilingPaise ? 'ready' : 'needs_input' })
  } else if (k.item.trim()) {
    intents.push({ side: 'demand', what: k.item, detail: k.goalTarget || 'Target not told yet — team will ask, not guess', status: k.goalTarget.trim() ? 'ready' : 'needs_input' })
  }
  if (k.customers.trim()) intents.push({ side: 'demand', what: `Reach ${k.customers}`, detail: `In ${k.location}, language ${k.language}`, status: 'ready' })
  return intents
}

export function memoryFacts(k: JudgeKnowledge, ownerName: string): MemoryFact[] {
  const rows: [string, string][] = [
    ['owner', ownerName], ['role', k.businessType], ['aim', k.aim], ['business', k.business],
    ['offer', k.businessType === 'Marketplace' ? k.category : k.products], ['customers', k.customers],
    ['location', k.location], ['current need', k.item], ['focus', k.focus],
    ['fee model', k.feeModel], ['margin', k.margin], ['goal target', k.goalTarget],
  ]
  return rows.filter(([, v]) => v !== undefined).map(([key, value]) => ({ key, value: value.trim(), origin: value.trim() ? 'you_told_us' as const : 'not_told_yet' as const }))
}

/** Adaptive six-agent registry: same team, jobs change with the business. */
export function agentJobs(k: JudgeKnowledge): AgentJob[] {
  const missing = !k.location.trim() || !k.focus.trim()
  const base: AgentJob[] = [
    { agent: 'Lead', job: `Owns ${k.focus || 'your first goal'} end to end`, status: missing ? 'needs_input' : 'ready' },
    { agent: 'Sourcing', job: 'Finds people and opportunities you do not have connections to', status: k.customers.trim() || k.category.trim() ? 'ready' : 'needs_input' },
    { agent: 'Negotiator', job: 'Drafts messages and follows up politely', status: 'waiting_your_yes' },
    { agent: 'Pooling', job: k.businessType === 'Marketplace' ? 'Forms the first buyer pool' : 'Groups repeat demand for better rates', status: 'needs_input' },
    { agent: 'Guard', job: isProcurementRole(k.businessType) ? 'Blocks prices above your ceiling and hidden fees' : k.businessType === 'Seller' ? `Protects your ${k.margin || 'target'} margin` : 'Blocks hidden fees and unproven claims', status: 'ready' },
    { agent: 'Benchmark', job: 'Explains options simply and keeps records', status: 'ready' },
  ]
  return base
}

export const MATCHES_NOTE = 'No live matches yet. Matches appear only when real buyers and suppliers join — the team never invents people.'
