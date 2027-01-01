'use client'
/**
 * Dhyey Board shell adapted: labelled rail, sidebar, right panels.
 * Chat-first personal-agent workspace. Signed-in dashboard and judge
 * dashboard render this exact component; judge mode is local state only
 * (no Neon writes), signed-in chats persist via /api/agent/chats.
 * Approvals underneath use the existing purchase decide flow.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUp, Box, CheckCircle2, CircleHelp, ClipboardCheck, CreditCard, Globe, Handshake, Home, LayoutDashboard, LogOut, Mail, Menu, MessageCircle, Mic, PanelRight, Paperclip, Pin,
  Plus, Search, ShieldCheck, SquarePen, Wrench, X,
} from 'lucide-react'
import { agents } from './agents'
import Mascot from './Mascot'
import TinyAsrVoice from './tinyasr-voice'
import { Brand } from './Home'
import Theme from './Theme'
import { request } from './request'
import { money, offer, saving } from './math'
import { routeSpecialists, boundChatLog, type ChatTurn } from '@/lib/task-routing'
import type { BridgeMatch } from '@/lib/bridge-matches'

export type WorkspaceItem = { id: string; product: string; paise: number; offerPaise?: number; quantity: number; status: string }
export type WorkspaceKnowledge = {
  business?: string; role?: string; aim?: string; focus?: string
  customers?: string; location?: string; offer?: string; need?: string
}
export type WorkspaceIntent = { side: string; what: string; detail: string; status: string }

type Thread = { id: string; title: string; agent: number; pinned: boolean; turns: ChatTurn[] }

function brain(q: string, agent: number, ctx: {
  name: string; k: WorkspaceKnowledge; pending: number; requests: WorkspaceItem[]; judge: boolean
}): string {
  const s = q.toLowerCase()
  const biz = ctx.k.business || ctx.k.offer || 'your business'
  const cust = ctx.k.customers || 'your customers'
  if (/^(hi|hello|hey|namaste|good (morning|evening|afternoon))\b/.test(s) || /how (do you do|are you)/.test(s))
    return `Hello ${ctx.name}. I am well, and your team is ready. We know ${biz}${ctx.k.location ? ` in ${ctx.k.location}` : ''}${ctx.k.focus ? `, and your focus is ${ctx.k.focus.toLowerCase()}` : ''}. ${ctx.pending ? `${ctx.pending} decision${ctx.pending > 1 ? 's need' : ' needs'} your yes in the panel.` : 'Nothing needs your yes right now.'} What shall we work on?`
  if (/who are you|what (can|do) you do|your (job|role)/.test(s))
    return `${agents[agent][2]} The six of us share one memory of ${biz}, so you never repeat yourself.`
  if (/find|customers?|buyers?|clients?|suppliers?|partners?|opportunit/.test(s))
    return `On it. I will look for the other side of ${biz}: ${cust}${ctx.k.location ? ` around ${ctx.k.location}` : ''}. Honest note: live matches appear only when real people join, so I will prepare a shortlist plan and outreach drafts for your yes instead of inventing names. Tell me one thing: who is your best customer today?`
  if (/draft|message|follow|reply|pitch|write/.test(s))
    return `Here is a draft you can approve or edit, nothing is sent without your yes:\n\n"Hello, I run ${biz}${ctx.k.location ? ` in ${ctx.k.location}` : ''}. We help ${cust}${ctx.k.focus ? ` with ${ctx.k.focus.toLowerCase()}` : ''}. May I share a short note on how we can help you this week?"\n\nWant it shorter, warmer, or in Hindi?`
  const margin = s.match(/(?:sell|price|charge)\D*(\d+(?:\.\d+)?)\D*(?:cost|buy|expense)\D*(\d+(?:\.\d+)?)/)
  if (margin) {
    const sell = parseFloat(margin[1]), cost = parseFloat(margin[2])
    const pct = sell > 0 ? ((sell - cost) / sell) * 100 : 0
    return `Deterministic maths: selling at ₹${sell.toLocaleString('en-IN')} with cost ₹${cost.toLocaleString('en-IN')} leaves ₹${(sell - cost).toLocaleString('en-IN')} per unit, a ${pct.toFixed(1)}% margin. Aster will flag anything that eats into it.`
  }
  if (/margin|profit|price|pricing|calculate|how much/.test(s))
    return `I can calculate that exactly, but I will not guess your numbers. Tell me your selling price and your cost, for example "sell 500, cost 320", and Tally will do the maths.`
  if (/pool|together|bulk|group/.test(s))
    return `Moss connects compatible supply and demand so small businesses get scale. For ${biz}, that could mean grouping demand with similar owners or bundling your offer for bigger buyers, identities and invoices always separate.`
  if (/hidden|fee|charge|risk|trust|verify|safe/.test(s))
    return `Aster is on watch: hidden charges, unsafe commitments and unproven claims get blocked before they reach you, and every price is checked against limits you set.`
  if (/approve|approval|decision|yes|pending/.test(s))
    return ctx.pending
      ? `${ctx.pending} decision${ctx.pending > 1 ? 's are' : ' is'} waiting in the "Needs your yes" panel. Review the price, then approve or decline. Nothing moves without you.`
      : `Nothing is waiting for your yes right now. When a deal or draft is ready, it will appear in the panel first.`
  if (/status|summary|update|progress|what.*working/.test(s))
    return `Your team is working on ${biz}. ${ctx.requests.length ? `${ctx.requests.length} business request${ctx.requests.length > 1 ? 's are' : ' is'} open.` : 'No business requests yet.'} ${ctx.pending ? `${ctx.pending} decision${ctx.pending > 1 ? 's need' : ' needs'} your yes.` : 'Nothing needs your yes right now.'}`
  if (/thank/.test(s)) return `Any time, ${ctx.name}. That is what your team is for.`
  return `I want to get this right for ${biz}, so I will not guess. Is this about finding people, drafting a message, pricing, or a decision waiting for you? Tell me a little more and the right specialist will take it.`
}

export default function Workspace({
  name, initial, sample = false, judgeMode = false, onDecide, knowledge = {}, intents = [], moneyNote, matchesNote, matches = [], lang = 'en',
}: {
  name: string
  initial: WorkspaceItem[]
  sample?: boolean
  judgeMode?: boolean
  onDecide?: (status: 'Approved' | 'Declined') => void
  knowledge?: WorkspaceKnowledge
  intents?: WorkspaceIntent[]
  moneyNote?: string
  matchesNote?: string
  matches?: BridgeMatch[]
  lang?: string
}) {
  const firstName = name.split(' ')[0]
  const [rows, setRows] = useState(initial)
  const [agent, setAgent] = useState(2)
  const [threads, setThreads] = useState<Thread[]>([
    { id: 'welcome', title: `Hello, ${firstName}`, agent: 2, pinned: true, turns: [] },
  ])
  const [activeId, setActiveId] = useState('welcome')
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [sidebar, setSidebar] = useState(false)
  const [panel, setPanel] = useState(() => initial.some((r) => r.status === 'Review'))
  const [panelTab, setPanelTab] = useState<'suppliers' | 'customers' | 'approvals' | 'records' | 'browser' | 'services'>(() => initial.some((r) => r.status === 'Review') ? 'approvals' : 'suppliers')
  const [liveMatches, setLiveMatches] = useState<BridgeMatch[]>(matches)
  const [bridgeNote, setBridgeNote] = useState('')
  const [voice, setVoice] = useState(false)
  const [browserTask, setBrowserTask] = useState('')
  const [browserDraft, setBrowserDraft] = useState('')
  const [serviceNote, setServiceNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const feed = useRef<HTMLDivElement>(null)
  const active = threads.find((t) => t.id === activeId) || threads[0]
  const pending = rows.filter((r) => r.status === 'Review')
  const approved = rows.filter((r) => r.status === 'Approved')
  const savedPaise = approved.reduce((a, b) => a + saving(b as any), 0)

  const suggestions = useMemo(() => {
    const base = [
      knowledge.customers ? `Find more ${knowledge.customers.toLowerCase()}` : 'Find me customers',
      'Draft a follow-up message',
      knowledge.focus ? `Help me with ${knowledge.focus.toLowerCase()}` : 'What is my team working on?',
      'Calculate my margin',
    ]
    return [...new Set(base)].slice(0, 3)
  }, [knowledge])

  // Signed-in: load persisted chats. Judge/sample: local state only.
  useEffect(() => {
    if (sample || judgeMode) return
    fetch('/api/agent/chats').then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d?.chats?.length) {
        const loaded: Thread[] = d.chats.map((c: any) => ({
          id: c.id, title: c.title, agent: c.agentIndex ?? 2, pinned: !!c.pinned, turns: boundChatLog(c.turns),
        }))
        setThreads(loaded); setActiveId(loaded[0].id); setAgent(loaded[0].agent)
      }
    }).catch(() => {})
  }, [sample, judgeMode])

  useEffect(() => { feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [active?.turns.length, agent])

  useEffect(() => {
    if (!panel || sample || judgeMode) return
    fetch('/api/bridge/match').then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d?.matches) return
      const mapped: BridgeMatch[] = d.matches.map((m: any) => {
        const ownNeed = m.need && !m.need.simulated
        const counterparty = ownNeed ? m.offer : m.need
        return {
          id: m.id, seeded: true, counterparty: counterparty?.ownerName || 'Bridge counterparty',
          trade: counterparty?.category || 'Business Bridge', score: m.score, reasons: m.reasons || [],
          supplierView: m.supplierView, customerView: m.customerView,
          nextStep: 'Suggested match only. Pico can draft an introduction for your yes; nothing is sent.',
          side: ownNeed ? 'supply' : 'demand', unitPaise: counterparty?.unitPaise ?? null, location: counterparty?.location || '',
        }
      })
      if (mapped.length) setLiveMatches(mapped)
    }).catch(() => {})
  }, [panel, sample, judgeMode])

  async function saveBridgeListing() {
    const intent = intents[0]
    const side = intent?.side === 'supply' || (!knowledge.need && knowledge.offer) ? 'supply' : 'demand'
    const title = (side === 'demand' ? knowledge.need || intent?.what : knowledge.offer || intent?.what) || knowledge.business || ''
    if (!title.trim()) { setBridgeNote('Tell your team what you offer or need first. Unknown facts are asked, never invented.'); return }
    setBusy(true); setBridgeNote('')
    try {
      const res = await fetch('/api/bridge/listings', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          side, ownerName: name, title, category: knowledge.role || knowledge.business || 'Business',
          description: knowledge.business || '', keywords: title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2).slice(0, 12),
          quantity: pending[0]?.quantity ?? null, unit: 'unit', unitPaise: pending[0]?.paise ?? null,
          location: knowledge.location || '', remote: false, language: 'en',
        }),
      })
      const d = await res.json().catch(() => null)
      if (!res.ok) throw new Error(d?.error || 'Could not save listing.')
      const mapped: BridgeMatch[] = (d.matches || []).map((m: any) => ({
        id: m.id, seeded: true, counterparty: m.counterparty.ownerName, trade: m.counterparty.category,
        score: m.score, reasons: m.reasons, supplierView: m.supplierView, customerView: m.customerView,
        nextStep: 'Seeded/simulated match. Pico can draft an introduction for your yes; nothing is sent.',
        side: m.counterparty.side, unitPaise: m.counterparty.unitPaise, location: m.counterparty.location,
      }))
      setLiveMatches(mapped)
      setPanelTab(side === 'demand' ? 'suppliers' : 'customers')
      setBridgeNote(mapped.length ? 'Listing saved. Suggested matches below; nothing contacted.' : (d.emptyReason || 'Listing saved. No match yet; nothing invented.'))
    } catch (e) { setBridgeNote(e instanceof Error ? e.message : 'Could not save listing.') } finally { setBusy(false) }
  }

  function openPanel(tab: typeof panelTab) { setPanelTab(tab); setPanel(true); setSidebar(false) }

  function persist(thread: Thread) {
    if (sample || judgeMode) return
    fetch('/api/agent/chats', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: thread.id.startsWith('local-') || thread.id === 'welcome' ? undefined : thread.id, title: thread.title, agentIndex: thread.agent, pinned: thread.pinned, turns: thread.turns }),
    }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d?.chat?.id && d.chat.id !== thread.id) {
        setThreads((ts) => ts.map((t) => (t.id === thread.id ? { ...t, id: d.chat.id } : t)))
        setActiveId((id) => (id === thread.id ? d.chat.id : id))
      }
    }).catch(() => {})
  }

  function send(value: string) {
    const q = value.trim()
    if (!q) return
    const routed = routeSpecialists(q, agent)[0]
    setAgent(routed)
    const answer = brain(q, routed, { name: firstName, k: knowledge, pending: pending.length, requests: rows, judge: judgeMode })
    const next: Thread = {
      ...active, agent: routed,
      title: active.turns.length === 0 ? q.slice(0, 42) : active.title,
      turns: boundChatLog([...active.turns, { q, a: answer, i: routed }]),
    }
    setThreads((ts) => ts.map((t) => (t.id === active.id ? next : t)))
    setText('')
    persist(next)
  }

  function newChat() {
    const t: Thread = { id: `local-${Date.now()}`, title: 'New chat', agent: 2, pinned: false, turns: [] }
    setThreads((ts) => [t, ...ts]); setActiveId(t.id); setAgent(2); setSidebar(false)
  }

  async function decide(item: WorkspaceItem, status: 'Approved' | 'Declined') {
    setBusy(true); setError('')
    try {
      if (!sample && !judgeMode && !item.id.startsWith('draft-') && item.id !== 'browser-plan') await request({ action: 'decide', id: item.id, status })
      setRows((rs) => rs.map((r) => (r.id === item.id ? { ...r, status } : r)))
      onDecide?.(status)
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.') } finally { setBusy(false) }
  }

  function browserVoice(tag: string) {
    const w = window as any
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition) { setError('Voice is unavailable in this browser. Type instead.'); return }
    const input = new Recognition(); input.lang = tag
    input.onresult = (e: any) => setText((prev) => (prev.trim() ? `${prev.trim()} ${e.results[0][0].transcript}` : e.results[0][0].transcript).slice(0, 2000))
    input.onerror = () => setError('Browser voice could not start. Type instead.')
    try { input.start() } catch { setError('Browser voice could not start. Type instead.') }
  }

  const memoryRows: [string, string | undefined][] = [
    ['Business', knowledge.business || knowledge.offer], ['Role', knowledge.role],
    ['Aim', knowledge.aim], ['Focus', knowledge.focus],
    ['Customers', knowledge.customers], ['Location', knowledge.location], ['Current need', knowledge.need],
  ]
  const knownMemory = memoryRows.filter(([, v]) => v?.trim())
  const visibleThreads = threads.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="workspace-shell flex h-dvh w-full overflow-hidden bg-[#fffdf8] text-left text-[#191815]">
      {/* Minimal labelled rail: Dhyey layout, adapted clean */}
      <nav aria-label="Workspace sections" className="workspace-rail hidden w-[76px] shrink-0 flex-col items-center gap-1 border-r border-[#191815]/8 bg-[#f6f2ea] px-1.5 py-3 md:flex">
        {([
          ['Home', Home, () => { location.href = '/' }],
          ['Workspace', LayoutDashboard, () => { setPanel(false); setSidebar(false) }],
          ['Matches', Handshake, () => openPanel('customers')],
          ['Approvals', ClipboardCheck, () => openPanel('approvals')],
          ['Browser', Globe, () => openPanel('browser')],
          ['Services', Wrench, () => openPanel('services')],
        ] as const).map(([label, Icon, action]) => (
          <button key={label} onClick={action} title={label} aria-label={label}
            className={`relative flex w-full flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10px] font-semibold leading-none ${((label === 'Matches' && panel && (panelTab === 'customers' || panelTab === 'suppliers')) || (label === 'Approvals' && panel && panelTab === 'approvals') || (label === 'Browser' && panel && panelTab === 'browser') || (label === 'Services' && panel && panelTab === 'services') || (label === 'Workspace' && !panel)) ? 'bg-white text-[#191815] shadow-sm' : 'text-stone-500 hover:bg-white hover:text-[#191815]'}`}>
            <Icon size={18} />{label}
            {label === 'Approvals' && pending.length > 0 && <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-[#c93412] text-[9px] text-white">{pending.length}</span>}
          </button>
        ))}
        <div className="mt-auto"><span className="grid size-9 place-items-center rounded-full bg-[#ece6d9] text-sm font-semibold uppercase" title={name}>{name[0]}</span></div>
      </nav>

      {/* Sidebar */}
      <aside className={`${sidebar ? 'fixed inset-y-0 left-0 z-40 flex shadow-2xl' : 'hidden'} w-[300px] shrink-0 flex-col border-r border-[#191815]/10 bg-[#f9f6f1] lg:flex`}>
        <div className="flex items-center justify-between px-5 pb-2 pt-5">
          <Brand />
          <button className="lg:hidden" aria-label="Close sidebar" onClick={() => setSidebar(false)}><X size={20} /></button>
        </div>
        <div className="space-y-1 px-3 pt-2">
          <button onClick={newChat} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 font-semibold hover:bg-white"><SquarePen size={18} /> New chat</button>
          <button onClick={() => send('Help me with a new business request')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 font-semibold hover:bg-white"><Plus size={18} /> Ask your team</button>
        </div>

        <div className="px-5 pb-1.5 pt-3 text-sm text-stone-500">Your team</div>
        <div className="flex items-center gap-1 px-2" role="group" aria-label="Choose an agent">
          {agents.map(([agentName], i) => (
            <button key={agentName} title={agentName} aria-label={agentName} aria-pressed={agent === i}
              onClick={() => { setAgent(i); setSidebar(false) }}
              className={`w-11 shrink-0 rounded-full p-0.5 transition ${agent === i ? 'bg-white shadow-sm ring-1 ring-[#191815]/15' : 'hover:bg-white'}`}>
              <Mascot index={i} />
            </button>
          ))}
        </div>
        <p className="px-5 pt-2 text-sm text-stone-500">{agents[agent][0]}</p>

        <nav aria-label="Workspace" className="space-y-0.5 px-3 pt-3">
          {([['customers','Matches'],['approvals',`Approvals${pending.length ? ` · ${pending.length}` : ''}`],['browser','Agent browser'],['services','Services'],['records','Records']] as const).map(([id,label]) => (
            <button key={id} onClick={() => { setPanelTab(id); setPanel(true); setSidebar(false) }} className="flex w-full items-center gap-3 rounded-xl px-3 py-1.5 font-semibold hover:bg-white">{label}</button>
          ))}
          <a href="/judge-demo" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 font-semibold hover:bg-white" onClick={() => { try{localStorage.removeItem('vs-demo');sessionStorage.removeItem('vs-demo')}catch{} }}>Start over · new business</a>
        </nav>
        <div className="px-4 pt-3">
          <label className="flex items-center gap-2 rounded-full bg-[#efe9dd] px-4 py-2.5 text-stone-500">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this session"
              className="w-full bg-transparent text-[15px] font-normal text-[#191815] outline-none placeholder:text-stone-400" />
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-16">
          <div className="px-2 pb-1 pt-3 text-sm text-stone-500">Pinned</div>
          {visibleThreads.filter((t) => t.pinned).map((t) => (
            <button key={t.id} onClick={() => { setActiveId(t.id); setAgent(t.agent); setSidebar(false) }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left ${t.id === active.id ? 'bg-[#efe9dd] font-semibold' : 'hover:bg-white'}`}>
              <Pin size={15} className="shrink-0 text-stone-400" /><span className="truncate">{t.title}</span>
            </button>
          ))}
          <div className="px-2 pb-1 pt-3 text-sm text-stone-500">Recent chats</div>
          {visibleThreads.filter((t) => !t.pinned).map((t) => (
            <button key={t.id} onClick={() => { setActiveId(t.id); setAgent(t.agent); setSidebar(false) }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left ${t.id === active.id ? 'bg-[#efe9dd] font-semibold' : 'hover:bg-white'}`}>
              <MessageCircle size={15} className="shrink-0 text-stone-400" /><span className="truncate">{t.title}</span>
            </button>
          ))}
          {visibleThreads.length === 0 && <p className="px-3 py-2 text-sm text-stone-500">No chats match your search.</p>}

          <div className="px-2 pb-1 pt-3 text-sm text-stone-500">Business requests</div>
          {intents.length > 0 ? intents.map((i) => (
            <div key={i.side + i.what} className="flex items-start gap-2.5 rounded-xl px-3 py-2">
              <Box size={16} className="mt-0.5 shrink-0 text-stone-400" />
              <span className="min-w-0"><span className="block truncate font-medium">{i.what}</span>
              <span className="text-[13px] text-stone-500">{i.side} · {i.status.replace('_', ' ')}</span></span>
            </div>
          )) : rows.length > 0 ? rows.map((r) => (
            <div key={r.id} className="flex items-start gap-2.5 rounded-xl px-3 py-2">
              <Box size={16} className="mt-0.5 shrink-0 text-stone-400" />
              <span className="min-w-0"><span className="block truncate font-medium">{r.product}</span>
              <span className="text-[13px] text-stone-500">{r.status === 'Review' ? 'Needs your yes' : r.status}</span></span>
            </div>
          )) : <p className="px-3 py-2 text-sm text-stone-500">No requests yet. Ask your team for anything your business needs.</p>}
        </div>

        <div className="border-t border-[#191815]/10 px-5 py-3.5 text-[13px] text-stone-500">
          {judgeMode ? 'Personal workspace · nothing saved' : sample ? 'Sample workspace · temporary chats' : 'Your private workspace · chats saved'}
          {!sample && !judgeMode && (
            <button disabled={busy} className="ml-3 inline-flex items-center gap-1 font-semibold text-[#191815] hover:text-black"
              onClick={async () => { await request({ action: 'logout' }).catch(() => {}); location.replace('/') }}>
              <LogOut size={14} /> Log out
            </button>
          )}
        </div>
      </aside>

      {/* Main chat */}
      <main id="main" className="flex min-w-0 flex-1 flex-col">
        <header className="workspace-header flex items-center gap-3 bg-[#fffdf8] px-4 py-3 sm:px-6">
          <button className="lg:hidden" aria-label="Open sidebar" onClick={() => setSidebar(true)}><Menu size={21} /></button>
          <span className="w-14 shrink-0 overflow-visible"><Mascot index={agent} /></span>
          <div className="min-w-0 flex-1">
            <p className="whitespace-nowrap text-[17px] font-semibold tracking-tight">{agents[agent][0]} <span className="ml-1 hidden text-sm font-medium text-stone-500 sm:inline">{agents[agent][1]}</span></p>
          </div>
          <button aria-label={active.pinned ? 'Unpin this chat' : 'Pin this chat'} title={active.pinned ? 'Unpin chat' : 'Pin chat'} aria-pressed={active.pinned}
            onClick={() => { const next = { ...active, pinned: !active.pinned }; setThreads((ts) => ts.map((t) => (t.id === active.id ? next : t))); persist(next) }}
            className={`grid size-10 shrink-0 place-items-center rounded-xl hover:bg-[#f3efe6] ${active.pinned ? 'text-[#c93412]' : 'text-stone-500'}`}><Pin size={18} /></button>
          <Theme />
          <button aria-label="Toggle activity panel" title="Needs your yes and business details"
            onClick={() => setPanel(!panel)} className="relative flex h-10 items-center gap-2 rounded-xl px-3 font-medium text-stone-500 hover:bg-[#f3efe6] hover:text-[#191815]">
            <PanelRight size={19} /><span className="hidden sm:inline">Details</span>
            {pending.length > 0 && <span className="ml-1 grid size-5 shrink-0 place-items-center rounded-full bg-[#c93412] text-[10px] font-semibold text-white">{pending.length}</span>}
          </button>
        </header>

        <div ref={feed} role="log" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto flex max-w-[860px] flex-col gap-5">
            {active.turns.length === 0 && (
              <div className="flex flex-col items-center pt-8 text-center sm:pt-14">
                <span className="w-36 shrink-0 sm:w-44"><Mascot index={agent} /></span>
                <h1 className="mt-4 !text-[34px] !font-semibold !leading-tight !tracking-tight sm:!text-[44px]">Hi {firstName}, what’s on your list?</h1>
                <p className="mt-3 max-w-[36em] text-[17px] leading-relaxed text-stone-500">
                  {knownMemory.length
                    ? `Your team knows ${knowledge.business || knowledge.offer || 'your business'}${knowledge.location ? ` in ${knowledge.location}` : ''}. ${knowledge.aim ? `Aim: ${knowledge.aim}.` : ''} Ask for anything your business needs.`
                    : 'Tell your team about your business once, then ask for anything it needs. Any business works.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {suggestions.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-[#191815]/12 bg-white px-4 py-2 text-[15px] text-stone-600 transition hover:border-[#191815]/35 hover:text-[#191815]">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {active.turns.map((turn, n) => (
              <div key={n} className="flex flex-col gap-3">
                <div className="ml-auto max-w-[85%] rounded-[22px] rounded-br-md bg-[#c93412] px-5 py-3.5 text-[17px] leading-relaxed text-white sm:max-w-[70%]">{turn.q}</div>
                <div className="flex max-w-[92%] items-start gap-3 sm:max-w-[82%]">
                  <span className="mt-1 w-9 shrink-0"><Mascot index={turn.i} /></span>
                  <div className="rounded-[22px] rounded-tl-md bg-[#f3efe6] px-5 py-4">
                    <strong className="mb-1 block text-sm font-semibold text-stone-500">{agents[turn.i][0]}</strong>
                    <p className="whitespace-pre-line !text-[17px] !leading-relaxed">{turn.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 pb-4 sm:px-8 sm:pb-6">
          <div className="mx-auto max-w-[860px]">
            <p className="pb-2 text-center text-[13px] text-stone-500">
              {judgeMode ? 'Simulated matches · nothing saved' : 'Simulated matches are labelled · nothing moves without your yes'}
            </p>
            {error && <p role="alert" className="pb-2 text-center text-sm font-medium text-red-700">{error}</p>}
            {voice && (
              <div className="mb-3 rounded-3xl border border-[#191815]/10 bg-white p-4 shadow-sm">
                <TinyAsrVoice lang={lang} onTranscript={(t) => setText((prev) => prev.trim() ? `${prev.trim()} ${t}` : t)} onFallback={browserVoice} />
              </div>
            )}
            <form className="rounded-[28px] border border-[#191815]/15 bg-white p-3 shadow-[0_18px_50px_-24px_rgba(25,24,21,0.45)]"
              onSubmit={(e) => { e.preventDefault(); send(text) }}>
              <textarea aria-label={`Message ${agents[agent][0]}`} value={text} rows={2} maxLength={2000}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text) } }}
                placeholder={`Message ${agents[agent][0]}…`}
                className="w-full resize-none bg-transparent px-3 pt-2 text-[17px] font-normal outline-none placeholder:text-stone-400" />
              <div className="flex items-center gap-1.5 px-1">
                <button type="button" aria-label="Tools" title="Business details"
                  onClick={() => setPanel(!panel)} className="flex items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-[#f3efe6]"><Plus size={18} /> Tools</button>
                <div className="ml-auto flex items-center gap-1.5">
                  <button type="button" aria-label="Attach" title="Attachments are not live yet; paste text instead"
                    onClick={() => setError('Attachments are not live yet. Paste the text and your team will read it.')}
                    className="grid size-10 place-items-center rounded-full hover:bg-[#f3efe6]"><Paperclip size={18} /></button>
                  <button type="button" aria-label="Speak with TinyASR on-device voice" aria-pressed={voice}
                    title="TinyASR on-device voice"
                    onClick={() => setVoice(!voice)}
                    className={`grid size-10 place-items-center rounded-full ${voice ? 'bg-[#c93412] text-white' : 'text-stone-500 hover:bg-[#f3efe6] hover:text-[#191815]'}`}><Mic size={18} /></button>
                  <button disabled={!text.trim()} aria-label="Send message"
                    className="grid size-11 place-items-center rounded-full bg-[#c93412] text-white transition disabled:opacity-35"><ArrowUp size={19} /></button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Activity panel */}
      {panel && (
        <aside className="fixed inset-y-0 right-0 z-40 flex w-[min(360px,92vw)] shrink-0 flex-col overflow-y-auto border-l border-[#191815]/10 bg-[#f9f6f1] shadow-2xl xl:static xl:shadow-none">
          <div className="flex items-center justify-between px-5 pb-2 pt-5">
            <h2 className="!text-[19px] !font-semibold">{panelTab === 'browser' ? 'Agent browser' : panelTab === 'services' ? 'Services' : panelTab === 'approvals' ? 'Approvals' : 'Your business'}</h2>
            <button aria-label="Close panel" onClick={() => setPanel(false)} className="grid size-9 place-items-center rounded-xl hover:bg-white"><X size={18} /></button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 px-5 pt-3" role="tablist" aria-label="Business panel">
            {([['suppliers','Suppliers'],['customers','Customers'],['approvals',`Approvals${pending.length ? ` · ${pending.length}` : ''}`],['browser','Browser'],['services','Services'],['records','Records']] as const).map(([id,label]) => (
              <button key={id} role="tab" aria-selected={panelTab === id} onClick={() => setPanelTab(id)}
                className={`min-w-0 whitespace-nowrap rounded-full px-2 py-1.5 text-[13px] font-semibold ${panelTab === id ? 'bg-[#191815] text-[#f9f6f1]' : 'bg-white text-stone-600 hover:text-[#191815]'}`}>{label}</button>
            ))}
          </div>

          {(panelTab === 'suppliers' || panelTab === 'customers') && (
          <section className="px-5 py-4">
            <p className="text-sm font-semibold">{panelTab === 'suppliers' ? 'Suppliers for what you need' : 'Customers for what you offer'}</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-500">Business Bridge matches, seeded/simulated until real owners join both sides. Suggested only; nothing is contacted without your yes.</p>
            {liveMatches.filter((m) => panelTab === 'suppliers' ? m.side === 'supply' : m.side === 'demand').map((m) => (
              <div key={m.id} className="mt-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#191815]/10">
                <p className="font-bold">{m.counterparty} <span className="font-medium text-stone-500">· {m.trade} · {m.score >= 80 ? 'strong match' : m.score >= 60 ? 'good match' : 'possible match'}</span></p>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{panelTab === 'suppliers' ? m.supplierView : m.customerView}</p>
                <p className="mt-2 text-[13px] leading-relaxed text-stone-500">{m.reasons.join(' · ')}</p>
                <p className="mt-2 text-[13px] font-medium">{m.nextStep}</p>
                <div className="mt-3 flex gap-2">
                  <button className="btn black !h-9 !px-4 !text-sm" onClick={() => { setPanelTab('approvals'); setRows((rs) => rs.some((r) => r.id === `draft-${m.id}`) ? rs : [{ id: `draft-${m.id}`, product: `Draft to ${m.counterparty}`, paise: m.unitPaise ?? 0, offerPaise: m.unitPaise ?? undefined, quantity: 1, status: 'Review' }, ...rs]) }}>Draft message</button>
                  <button className="btn outlineBtn !h-9 !px-4 !text-sm" onClick={() => { setPanel(false); send(`Ask Kito about ${m.counterparty}`) }}>Ask Kito</button>
                </div>
              </div>
            ))}
            {liveMatches.filter((m) => panelTab === 'suppliers' ? m.side === 'supply' : m.side === 'demand').length === 0 && (
              <p className="mt-3 text-[15px] leading-relaxed text-stone-600">No {panelTab} match yet{knowledge.location ? ` around ${knowledge.location}` : ''}. {panelTab === 'suppliers' ? 'Tell Echo exactly what you need, quantity with unit, and your private ceiling. The team never invents people.' : 'Tell Echo what you offer and who it is for. The team never invents people.'}</p>
            )}
            {!sample && !judgeMode && (
              <button disabled={busy} onClick={saveBridgeListing} className="btn black mt-4 !h-10 !text-sm disabled:opacity-35">Save my listing and match</button>
            )}
            {bridgeNote && <p className="mt-3 text-sm font-medium text-stone-600">{bridgeNote}</p>}
            <p className="mt-3 text-sm text-stone-500">{matchesNote || 'Live matches begin when real owners join both sides.'}</p>
          </section>
          )}

          {panelTab === 'approvals' && (
          <section className="px-5 py-4">
            <p className="text-sm font-semibold">Needs your yes{pending.length > 0 ? ` · ${pending.length}` : ''}</p>
            {pending.length === 0
              ? <p className="mt-2 text-[15px] leading-relaxed text-stone-600">All caught up. Drafts and deals wait here for your yes, never sent or spent without it.</p>
              : pending.map((item) => (
                <div key={item.id} className="mt-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#191815]/10">
                  <p className="font-bold">{item.product}</p>
                  <p className="mt-1 text-sm text-stone-600">{item.paise === 0 ? 'Draft or plan only. Approving records your yes; nothing is sent, visited, bought or paid automatically.' : offer(item as any) === null ? `${item.quantity.toLocaleString('en-IN')} units · max ${money(item.paise)} each · no seeded or live quote yet` : `${item.quantity.toLocaleString('en-IN')} units · best safe seeded ${money(offer(item as any) as number)} each · total ${money((offer(item as any) as number) * item.quantity)} · you save ${money(saving(item as any))}`}</p>
                  <p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-stone-400">Simulated offer · no real order</p>
                  {offer(item as any) !== null && <p className="mt-2 text-sm leading-relaxed text-stone-600">Tally: {money(offer(item as any) as number)} × {item.quantity.toLocaleString('en-IN')} = {money((offer(item as any) as number) * item.quantity)}. Your ceiling {money(item.paise)} × {item.quantity.toLocaleString('en-IN')} = {money(item.paise * item.quantity)}. Saving {money(saving(item as any))}. If approved: record is created, nothing sent or paid automatically. If rejected: nothing happens.</p>}
                  {offer(item as any) !== null && (offer(item as any) as number) > item.paise && <p role="alert" className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">Aster blocked: this offer crosses your ceiling. It cannot be approved as safe.</p>}
                  <div className="mt-3 flex gap-2">
                    <button disabled={busy || (item.paise > 0 && offer(item as any) === null) || ((offer(item as any) as number) > item.paise && item.paise > 0)} onClick={() => decide(item, 'Approved')} className="btn black !h-10 flex-1 !text-sm">Yes, approve</button>
                    <button disabled={busy} onClick={() => decide(item, 'Declined')} className="btn outlineBtn !h-10 flex-1 !text-sm">Decline</button>
                  </div>
                </div>
              ))}
          </section>
          )}

          {panelTab === 'browser' && (
          <section className="px-5 py-4">
            <p className="text-sm font-semibold">Personal browser for your business</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-500">Give Echo a research task. Live browsing is not connected in this build, so no site is visited and no evidence is invented. The team prepares the plan and draft findings structure for your approval first.</p>
            <label className="mt-4 block text-sm font-semibold" htmlFor="browser-task">Research task</label>
            <textarea id="browser-task" value={browserTask} onChange={(e) => setBrowserTask(e.target.value)} rows={3} maxLength={500}
              placeholder={`Example: Find ${knowledge.customers || 'potential customers'} for ${knowledge.business || knowledge.offer || 'my business'}${knowledge.location ? ` around ${knowledge.location}` : ''}`}
              className="mt-2 w-full resize-none rounded-2xl border border-[#191815]/15 bg-white p-3 text-[15px] outline-none placeholder:text-stone-400" />
            <button disabled={!browserTask.trim()} onClick={() => setBrowserDraft(browserTask.trim())} className="btn black mt-3 !h-10 !text-sm disabled:opacity-35">Prepare research plan</button>
            {browserDraft && (
              <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#191815]/10">
                <p className="font-bold">Draft plan · waiting for your yes</p>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">Task: {browserDraft}</p>
                <dl className="mt-3 space-y-2 text-sm leading-relaxed">
                  <div><dt className="font-semibold">Sites visited</dt><dd className="text-stone-600">None yet. Live browser not connected.</dd></div>
                  <div><dt className="font-semibold">Evidence</dt><dd className="text-stone-600">No screenshots or links yet; they will be attached here when browsing is connected.</dd></div>
                  <div><dt className="font-semibold">Draft findings</dt><dd className="text-stone-600">Echo will compare sources, Aster will flag hidden costs and unsafe claims, Tally will check every number.</dd></div>
                  <div><dt className="font-semibold">External action</dt><dd className="text-stone-600">Blocked until you approve. Nothing is sent, submitted, bought or paid automatically.</dd></div>
                </dl>
                <div className="mt-3 flex gap-2">
                  <button className="btn black !h-9 flex-1 !px-4 !text-sm" onClick={() => { setPanelTab('approvals'); setRows((rs) => rs.some((r) => r.id === 'browser-plan') ? rs : [{ id: 'browser-plan', product: `Browser research: ${browserDraft.slice(0, 60)}`, paise: 0, quantity: 1, status: 'Review' }, ...rs]) }}>Send to approvals</button>
                  <button className="btn outlineBtn !h-9 flex-1 !px-4 !text-sm" onClick={() => setBrowserDraft('')}>Discard</button>
                </div>
              </div>
            )}
          </section>
          )}

          {panelTab === 'services' && (
          <section className="px-5 py-4">
            <p className="text-sm font-semibold">Connections, honestly labelled</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-500">Only connected services act. Everything else stays draft-only or waits for setup.</p>
            <div className="mt-3 space-y-2">
              {([
                ['Business chat', MessageCircle, 'Connected', 'Your six specialists share this workspace memory.', 'Open chat', () => setPanel(false)],
                ['Agent browser', Globe, 'Not connected', 'Research plans and evidence will live here once live browsing is connected.', 'Open browser', () => setPanelTab('browser')],
                ['Voice · TinyASR', Mic, 'Connected on-device', 'Language packs download once, then transcription stays on this device.', 'Use voice', () => { setPanel(false); setVoice(true) }],
                ['WhatsApp', MessageCircle, 'Draft only', 'Pico drafts messages. Nothing is sent without your yes.', 'Draft message', () => { setPanel(false); send('Draft a follow-up message') }],
                ['Email', Mail, 'Not connected', 'No email provider is connected, so verification and sending are unavailable.', 'Setup note', () => setServiceNote('Email needs a verified sending domain or provider before it can send. No fake delivery is claimed.')],
                ['Payments', CreditCard, 'Human only', 'Payments are never automatic. You approve and pay yourself.', 'How it works', () => setServiceNote('Aster blocks unsafe or over-ceiling deals. Approved work creates a record only; money movement stays with you.')],
              ] as const).map(([label, Icon, status, detail, action, onAction]) => (
                <div key={label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#191815]/10">
                  <div className="flex items-center gap-2.5"><Icon size={18} className="text-stone-500" /><p className="font-bold">{label}</p><span className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-bold ${status.startsWith('Connected') ? 'bg-emerald-50 text-emerald-700' : status === 'Draft only' || status === 'Human only' ? 'bg-amber-50 text-amber-700' : 'bg-stone-100 text-stone-500'}`}>{status}</span></div>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{detail}</p>
                  <button onClick={onAction} className="mt-2.5 rounded-full bg-[#f3efe6] px-3.5 py-1.5 text-sm font-semibold hover:bg-[#ece6d9]">{action}</button>
                </div>
              ))}
            </div>
            {serviceNote && <p className="mt-3 rounded-2xl bg-[#f3efe6] p-3 text-sm leading-relaxed text-stone-600">{serviceNote}</p>}
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-stone-500"><ShieldCheck size={16} className="mt-0.5 shrink-0" /> No service sends, spends or commits without your approval.</p>
          </section>
          )}

          {panelTab === 'records' && (<>
          <section className="px-5 py-4">
            <p className="text-sm font-semibold">Business memory</p>
            {knownMemory.length ? (<>
              <p className="mt-1 text-sm text-stone-500">Everything here is what you told us.</p>
              {knownMemory.map(([label, value]) => (
              <p key={label} className="mt-2 text-[15px]"><span className="font-medium">{label}:</span> <span className="text-stone-600">{value}</span></p>
            ))}</>) : <p className="mt-2 text-[15px] leading-relaxed text-stone-600">Not told yet. Tell your team about your business in chat, or open your team page to add your story. Unknown facts are asked, never invented.</p>}
            {!judgeMode && <a href="/agent-flow" className="mt-3 inline-block rounded-full bg-[#fa4e23]/10 px-3 py-1 font-medium text-[#cd3912] hover:bg-[#fa4e23]/20">Open your team page</a>}
          </section>

          <section className="border-t border-[#191815]/10 px-5 py-4">
            <p className="text-sm font-semibold">Supply and demand</p>
            {intents.length ? intents.map((i) => (
              <p key={i.side + i.what} className="mt-2 text-[15px] leading-relaxed">
                <span className="text-stone-500">{i.side}</span> · <span className="font-medium">{i.what}</span><br />
                <span className="text-stone-600">{i.detail} ({i.status.replace('_', ' ')})</span>
              </p>
            )) : <p className="mt-2 text-[15px] leading-relaxed text-stone-600">Your offers and needs appear here as your team learns them.</p>}
            <p className="mt-2 text-sm text-stone-500">{'Matches live in Suppliers and Customers tabs. ' + (matchesNote || 'No live matches yet. As the Business Bridge, matches appear when both sides join: people who need what you offer, and people who can supply what you need. The team never invents people.')}</p>
          </section>

          <section className="border-t border-[#191815]/10 px-5 py-4">
            <p className="text-sm font-semibold">Approved work</p>
            {approved.length ? approved.map((r) => <p key={r.id} className="mt-2 text-[15px]"><span className="font-medium">{r.product}</span> <span className="text-stone-500">· Approved · record created, nothing sent automatically</span></p>) : <p className="mt-2 text-[15px] text-stone-600">Approved work will appear here.</p>}
          </section>
          <section className="border-t border-[#191815]/10 px-5 py-4">
            <p className="text-sm font-semibold">Money</p>
            <p className="mt-2 text-[15px] leading-relaxed">{moneyNote || (savedPaise > 0 ? `Saved so far ${money(savedPaise)} on approved deals, against your own ceiling.` : 'No completed deals yet, so no savings are claimed. Records build as work completes.')}</p>
          </section>

          <section className="border-t border-[#191815]/10 px-5 py-4 pb-8">
            <p className="text-sm font-semibold">Agent trace</p>
            {agents.map(([agentName], i) => (
              <button key={agentName} onClick={() => setAgent(i)} className="mt-1 flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-white">
                <span className="w-8 shrink-0"><Mascot index={i} /></span>
                <span className="font-medium">{agentName}</span>
              </button>
            ))}
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-stone-500"><CircleHelp size={16} className="mt-0.5 shrink-0" /> Every price check and decision is recorded. Simulated parts stay labelled simulated.</p>
          </section>
          </>)}
        </aside>
      )}
    </div>
  )
}
