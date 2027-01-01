// Derived from indian-pincodes 1.1.0. See src/data/indian-pincodes-LICENSE.txt.
import rows from '../data/postal.json'
import { issues, type Business } from './business'
const zones = rows.map((row) => {
  const [pin, district, state, ...names] = row.split('|')
  return { pin, district, state, names }
})
export function validate(b: Business) {
  const e = issues(b),
    zone = zones.find((z) => z.pin === b.pin && z.district === b.district && z.state === b.state)
  if (!zone) e.pin = 'Choose a matching PIN and district from the postal directory.'
  return e
}
export function lookup(term: string) {
  const q = term
    .trim()
    .toLowerCase()
    .replace('bengaluru', 'bangalore')
    .replace('gurugram', 'gurgaon')
  if (q.length < 3 || q.length > 60) return []
  const out = []
  const numeric = /^\d+$/.test(q)
  for (const { pin, district, state, names } of zones) {
    if (numeric && !pin.startsWith(q)) continue
    for (const locality of names) {
      if (numeric || locality.toLowerCase().startsWith(q) || district.toLowerCase().startsWith(q)) {
        out.push({ pin, district, state, locality })
        if (out.length >= 20) return out
      }
    }
  }
  return out
}
