'use client'
import { useEffect, useState } from 'react'
import Board from '../Board'
import { api } from '../request'

export default function Dashboard() {
  const [state, setState] = useState<{ name: string; initial: any[] } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    ;(async () => {
      try {
        const me = await api('/api/auth/me')
        const [approval, quotes, audit] = await Promise.allSettled([
          api('/api/approval'),
          api('/api/quotes'),
          api('/api/audit'),
        ])
        void quotes
        void audit
        const intent =
          approval.status === 'fulfilled' ? approval.value.intent : null
        setState({
          name: me.user?.fullName || me.user?.name || me.activeWorkspace?.name || 'Founder',
          initial: intent
            ? [
                {
                  id: String(intent.id),
                  product: intent.item || 'Food-grade jars',
                  quantity: intent.quantity,
                  paise: intent.ceilingPaise,
                  status: 'Review' as const,
                },
              ]
            : [],
        })
      } catch {
        location.replace('/login')
      }
    })().catch(() => setError('Could not open your workspace.'))
  }, [])
  if (error) return <main className="p-10">{error}</main>
  if (!state) return <main className="p-10">Opening your agent portal…</main>
  return <Board name={state.name} initial={state.initial} />
}
