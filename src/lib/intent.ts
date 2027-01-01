// Prefer the requested task over incidental mentions of suppliers or prices.
const skills = [
  [/\b(find|source|shortlist|compare|sourcing|customers?|clients?|partners?)\b/i, /\b(suppliers?|vendors?|manufacturers?|customers?|clients?|partners?)\b/i],
  [
    /\b(draft|write|negotiate|negotiation|email|message|bargain|rfq)\b/i,
    /\b(lower|discount|enquiry)\b/i,
  ],
  [/\b(summary|overview|history|track|status|delivery update)\b/i, /\b(my orders|my requests)\b/i],
  [/\b(bridge|connect|both sides|supply|demand|pool|pooling)\b/i, /\b(customers?|suppliers?|partners?|bulk|volume)\b/i],
  [/\b(hidden|risk|inspect|quality|checklist|verify|fraud)\b/i, /\b(freight|gst|tax|fees?)\b/i],
  [/\b(calculate|savings?|margin|profit|total|math|landed)\b/i, /\b(budget|cost|price)\b/i],
]
export function specialists(text: string, fallback: number) {
  const q = text.split('\nAttachment:')[0].replace(/https?:\/\/\S+/g, '')
  const matches = skills
    .map(([primary, secondary], id) => ({
      id,
      score: (primary.test(q) ? 4 : 0) + (secondary.test(q) ? 1 : 0),
    }))
    .filter((m) => m.score)
    .sort((a, b) => b.score - a.score || b.id - a.id)
  return matches.length ? matches.slice(0, 3).map((m) => m.id) : [fallback]
}
