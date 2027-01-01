export type Turn = { q: string; a: string }
export type Thread = { agent: number; order: string; turns: Turn[]; pinned: boolean }
export function parseThreads(input: unknown): Thread[] | null {
  if (
    !Array.isArray(input) ||
    input.length > 40 ||
    !input.length ||
    JSON.stringify(input).length > 500000
  )
    return null
  const result: Thread[] = []
  for (const t of input) {
    if (
      !Number.isInteger(t?.agent) ||
      t.agent < 0 ||
      t.agent > 5 ||
      typeof t.order !== 'string' ||
      t.order.length > 100 ||
      typeof t.pinned !== 'boolean' ||
      !Array.isArray(t.turns) ||
      t.turns.length > 60
    )
      return null
    const turns: Turn[] = []
    for (const m of t.turns) {
      if (
        typeof m?.a !== 'string' ||
        typeof m.q !== 'string' ||
        m.q.length > 4000 ||
        m.a.length > 10000
      )
        return null
      turns.push({ a: m.a, q: m.q })
    }
    result.push({ agent: t.agent, order: t.order, turns, pinned: t.pinned })
  }
  return result
}
