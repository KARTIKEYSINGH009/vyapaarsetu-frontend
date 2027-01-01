import { seededQuotesFor } from '@/lib/judge-knowledge'

export type Item = { paise: number; quantity: number; product: string; offerPaise?: number }
export const money = (n: number) =>
  '₹' + (n / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })
/** Stated seeded/canonical price only. Null means no quote exists yet. */
export const offer = (row: Item): number | null => {
  if (row.offerPaise && row.offerPaise > 0 && row.offerPaise <= row.paise) return row.offerPaise
  const quotes = seededQuotesFor(row.product, row.paise).filter((q) => !q.blocked)
  return quotes.sort((a, b) => a.landedPaise - b.landedPaise)[0]?.landedPaise ?? null
}
export const saving = (row: Item) => {
  const unit = offer(row)
  return unit === null ? 0 : (row.paise - unit) * row.quantity
}
