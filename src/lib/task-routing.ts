/**
 * Specialist task routing, adapted from TEAM SON teammate Dhyey Patel's
 * VyapaarSetu repo (github.com/DhyeyPatel007/vyapaarsetu, src/lib/intent.ts)
 * and generalised from procurement-only to any business: the requested task
 * wins over incidental mentions, URLs and attachment text never route.
 *
 * Agent indices match src/app/(frontend)/agents.ts order:
 * 0 Echo (sourcing), 1 Pico (negotiator), 2 Kito (lead), 3 Moss (pooling), 4 Aster (guard), 5 Tally (benchmark).
 */
const skills: [number, RegExp, RegExp][] = [
  // Echo: find people, customers, suppliers, opportunities.
  [0, /\b(find|source|shortlist|compare|search|discover)\b/i, /\b(suppliers?|vendors?|customers?|buyers?|partners?|opportunit\w*|clients?)\b/i],
  // Pico: draft, message, bargain, follow up.
  [1, /\b(draft|write|negotiat\w*|email|message|bargain|follow.?up|reply|pitch)\b/i, /\b(lower|discount|enquiry|inquiry|quote|offer)\b/i],
  // Kito: plan, goal, status, summary, start.
  [2, /\b(plan|summary|overview|history|track|status|start|goal|aim|next step)\b/i, /\b(my business|my orders|my requests|growth)\b/i],
  // Moss: combine supply or demand.
  [3, /\b(pool|pooling|pooled|combine|group|together)\b/i, /\b(bulk|volume|demand|supply|orders?)\b/i],
  // Aster: hidden charges, risk, verification.
  [4, /\b(hidden|risk|inspect|quality|checklist|verify|fraud|safe|trust)\b/i, /\b(freight|gst|tax|fees?|charges?|terms)\b/i],
  // Tally: maths, margin, price comparison.
  [5, /\b(calculate|savings?|margin|profit|total|math|landed|compare prices?)\b/i, /\b(budget|cost|price|rate)\b/i],
]

export function routeSpecialists(text: string, fallback: number): number[] {
  const q = text.split('\nAttachment:')[0].replace(/https?:\/\/\S+/g, '')
  const matches = skills
    .map(([id, primary, secondary]) => ({
      id,
      score: (primary.test(q) ? 4 : 0) + (secondary.test(q) ? 1 : 0),
    }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.id - b.id)
  return matches.length ? matches.slice(0, 3).map((m) => m.id) : [fallback]
}

/** Bounded chat history, adapted from Dhyey's chat-state validation idea:
 *  keep at most 60 turns, each side length-capped, unknown keys dropped. */
export type ChatTurn = { q: string; a: string; i: number }
export function boundChatLog(input: unknown): ChatTurn[] {
  if (!Array.isArray(input)) return []
  const out: ChatTurn[] = []
  for (const t of input.slice(-60)) {
    if (
      typeof t?.q !== 'string' || typeof t?.a !== 'string' ||
      !Number.isInteger(t?.i) || t.i < 0 || t.i > 5
    ) continue
    out.push({ q: t.q.slice(0, 4000), a: t.a.slice(0, 10000), i: t.i })
  }
  return out
}
