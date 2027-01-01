'use client'
/**
 * Chat-first personal-agent workspace. Signed-in dashboard and judge
 * dashboard render this exact component; judge mode is local state only
 * (no Neon writes), signed-in chats persist via /api/agent/chats.
 * Approvals underneath use the existing purchase decide flow.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUp, BadgeCheck, Box, ChevronDown, CircleHelp, Globe, Home, LayoutGrid,
  ListChecks, LogOut, Menu, MessageCircle, Mic, PanelRight, Paperclip, Pin,
  Plus, Search, SquarePen, X,
} from 'lucide-react'
import { agents } from './agents'
import Mascot from './Mascot'
import TinyAsrVoice from './tinyasr-voice'
import { Brand } from './Home'
import { request } from './request'
import { money, offer, saving } from './math'
import { routeSpecialists, boundChatLog, type ChatTurn } from '@/lib/task-routing'

export type WorkspaceItem = { id: string; product: string; paise: number; quantity: number; status: string }
export type WorkspaceKnowledge = {
  business?: string; role?: string; aim?: string; focus?: string
  customers?: string; location?: string; offer?: string; need?: string
}
export type WorkspaceIntent = { side: string; what: string; detail: string; status: string }

type Thread = { id: string; title: string; agent: number; pinned: boolean; turns: ChatTurn[] }

const STATUS = ['Working', 'Ready', 'On watch', 'Ready', 'Guarding', 'Checking'] as const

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
    return `Deterministic maths: selling at ₹${sell.toLocaleString('en-IN')} with cost ₹${cost.toLocaleString('en-IN')} leaves ₹${(sell - cost).toLocaleString('en-IN')} per unit, a ${pct.toFixed(1)}% margin. Guard will flag anything that eats into it.`
  }
  if (/margin|profit|price|pricing|calculate|how much/.test(s))
    return `I can calculate that exactly, but I will not guess your numbers. Tell me your selling price and your cost, for example "sell 500, cost 320", and Benchmark will do the maths.`
  if (/pool|together|bulk|group/.test(s))
    return `Pooling connects compatible supply and demand so small businesses get scale. For ${biz}, that could mean grouping demand with similar owners or bundling your offer for bigger buyers, identities and invoices always separate.`
  if (/hidden|fee|charge|risk|trust|verify|safe/.test(s))
    return `Guard is on watch: hidden charges, unsafe commitments and unproven claims get blocked before they reach you, and every price is checked against limits you set.`
  if (/approve|approval|decision|yes|pending/.test(s))
    return ctx.pending
      ? `${ctx.pending} decision${ctx.pending > 1 ? 's are' : ' is'} waiting in the "Needs your yes" panel. Review the price, then approve or decline. Nothing moves without you.`
      : `Nothing is waiting for your yes right now. When a deal or draft is ready, it will appear in the panel first.`
  if (/status|summary|update|progress|what.*working/.test(s))
    return `Team status for ${biz}: ${agents.map((a, i) => `${a[0]} ${STATUS[i].toLowerCase()}`).join(', ')}. ${ctx.requests.length ? `${ctx.requests.length} business request${ctx.requests.length > 1 ? 's' : ''} on the board.` : 'No business requests yet.'} ${ctx.judge ? 'This judge workspace saves nothing.' : 'Your chats here are saved to your workspace.'}`
  if (/thank/.test(s)) return `Any time, ${ctx.name}. That is what your team is for.`
  return `I want to get this right for ${biz}, so I will not guess. Is this about finding people, drafting a message, pricing, or a decision waiting for you? Tell me a little more and the right specialist will take it.`
}

export default function Workspace({
  name, initial, sample = false, judgeMode = false, onDecide, knowledge = {}, intents = [], moneyNote, matchesNote,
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
  const [panel, setPanel] = useState(true)
  const [voice, setVoice] = useState(false)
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
    return [...new Set(base)].slice(0, 4)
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

  useEffect(() => { if (window.innerWidth < 1280) setPanel(false) }, [])
  useEffect(() => { feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: 'smooth' }) }, [active?.turns.length, agent])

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
      if (!sample && !judgeMode) await request({ action: 'decide', id: item.id, status })
      setRows((rs) => rs.map((r) => (r.id === item.id ? { ...r, status } : r)))
      onDecide?.(status)
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.') } finally { setBusy(false) }
  }

  function browserVoice(tag: string) {
    const w = window as any
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition) { setError('Voice is unavailable in this browser. Type instead.'); return }
    const input = new Recognition(); input.lang = tag
    input.onresult = (e: any) => setText(e.results[0][0].transcript.slice(0, 500))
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
    <div className="flex h-dvh w-full overflow-hidden bg-[#fffdf8] text-left text-[#191815]">
      {/* Icon rail */}
      <div className="hidden w-14 shrink-0 flex-col items-center gap-2 border-r border-[#191815]/10 bg-[#f3efe6] py-4 md:flex">
        <a href="/" aria-label="Home" className="grid size-10 place-items-center rounded-xl bg-white shadow-sm"><Home size={19} /></a>
        <button aria-label="Chats" className="grid size-10 place-items-center rounded-xl bg-[#191815] text-white"><MessageCircle size={19} /></button>
        <button aria-label="Team" onClick={() => setPanel(true)} className="grid size-10 place-items-center rounded-xl hover:bg-white"><LayoutGrid size={19} /></button>
        <button aria-label="Requests" onClick={() => setPanel(true)} className="grid size-10 place-items-center rounded-xl hover:bg-white"><ListChecks size={19} /></button>
        <a href="/judge-demo" aria-label="Personal setup" className="grid size-10 place-items-center rounded-xl hover:bg-white"><Globe size={19} /></a>
        <div className="mt-auto flex flex-col items-center gap-2">
          <span className="grid size-10 place-items-center rounded-full bg-[#ffd6bc] font-bold uppercase" title={name}>{name[0]}</span>
        </div>
      </div>

      {/* Sidebar */}
      <aside className={`${sidebar ? 'fixed inset-y-0 left-0 z-40 flex shadow-2xl' : 'hidden'} w-[300px] shrink-0 flex-col border-r border-[#191815]/10 bg-[#f9f6f1] lg:flex`}>
        <div className="flex items-center justify-between px-5 pb-2 pt-5">
          <Brand />
          <button className="lg:hidden" aria-label="Close sidebar" onClick={() => setSidebar(false)}><X size={20} /></button>
        </div>
        <div className="space-y-1 px-3 pt-2">
          <button onClick={newChat} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-white"><SquarePen size={18} /> New chat</button>
          <button onClick={() => send('I have a new business request')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-white"><Plus size={18} /> New request</button>
        </div>

        <div className="px-5 pb-1 pt-5 text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Your team</div>
        <div className="space-y-0.5 px-3">
          {agents.map(([agentName, job], i) => (
            <button key={agentName} onClick={() => { setAgent(i); setSidebar(false) }} aria-pressed={agent === i}
              className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left transition ${agent === i ? 'bg-white shadow-sm ring-1 ring-[#191815]/10' : 'hover:bg-white/70'}`}>
              <span className="w-9 shrink-0"><Mascot index={i} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-semibold leading-tight">{agentName}
                  <span className={`size-2 rounded-full ${STATUS[i] === 'Working' ? 'bg-[#fa4e23]' : 'bg-emerald-500'}`} aria-label={STATUS[i]} />
                </span>
                <span className="block truncate text-[13px] text-stone-500">{job}</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wide text-stone-400">{STATUS[i]}</span>
            </button>
          ))}
        </div>

        <div className="px-4 pt-4">
          <label className="flex items-center gap-2 rounded-full bg-[#efe9dd] px-4 py-2.5 text-stone-500">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this session"
              className="w-full bg-transparent text-[15px] font-normal text-[#191815] outline-none placeholder:text-stone-400" />
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <div className="px-2 pb-1 pt-5 text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Pinned</div>
          {visibleThreads.filter((t) => t.pinned).map((t) => (
            <button key={t.id} onClick={() => { setActiveId(t.id); setAgent(t.agent); setSidebar(false) }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left ${t.id === active.id ? 'bg-[#efe9dd] font-semibold' : 'hover:bg-white'}`}>
              <Pin size={15} className="shrink-0 text-[#fa4e23]" /><span className="truncate">{t.title}</span>
            </button>
          ))}
          <div className="px-2 pb-1 pt-4 text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Recent chats</div>
          {visibleThreads.filter((t) => !t.pinned).map((t) => (
            <button key={t.id} onClick={() => { setActiveId(t.id); setAgent(t.agent); setSidebar(false) }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left ${t.id === active.id ? 'bg-[#efe9dd] font-semibold' : 'hover:bg-white'}`}>
              <MessageCircle size={15} className="shrink-0 text-stone-400" /><span className="truncate">{t.title}</span>
            </button>
          ))}
          {visibleThreads.length === 0 && <p className="px-3 py-2 text-sm text-stone-500">No chats match your search.</p>}

          <div className="px-2 pb-1 pt-5 text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Business requests</div>
          {intents.length > 0 ? intents.map((i) => (
            <div key={i.side + i.what} className="flex items-start gap-2.5 rounded-xl px-3 py-2">
              <Box size={16} className="mt-0.5 shrink-0 text-stone-400" />
              <span className="min-w-0"><span className="block truncate font-medium">{i.what}</span>
              <span className="text-[12px] font-bold uppercase tracking-wide text-[#cd3912]">{i.side} · {i.status.replace('_', ' ')}</span></span>
            </div>
          )) : rows.length > 0 ? rows.map((r) => (
            <div key={r.id} className="flex items-start gap-2.5 rounded-xl px-3 py-2">
              <Box size={16} className="mt-0.5 shrink-0 text-stone-400" />
              <span className="min-w-0"><span className="block truncate font-medium">{r.product}</span>
              <span className="text-[12px] font-bold uppercase tracking-wide text-stone-500">{r.status === 'Review' ? 'Needs your yes' : r.status}</span></span>
            </div>
          )) : <p className="px-3 py-2 text-sm text-stone-500">No requests yet. Ask your team for anything your business needs.</p>}
        </div>

        <div className="border-t border-[#191815]/10 px-5 py-3.5 text-[13px] text-stone-500">
          {judgeMode ? 'Judge workspace · no sign-in, nothing saved' : sample ? 'Sample workspace · temporary chats' : 'Your private workspace · chats saved'}
          {!sample && !judgeMode && (
            <button disabled={busy} className="ml-3 inline-flex items-center gap-1 font-semibold text-[#191815] hover:text-[#fa4e23]"
              onClick={async () => { await request({ action: 'logout' }).catch(() => {}); location.replace('/') }}>
              <LogOut size={14} /> Log out
            </button>
          )}
        </div>
      </aside>

      {/* Main chat */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-[#191815]/10 px-4 py-3 sm:px-6">
          <button className="lg:hidden" aria-label="Open sidebar" onClick={() => setSidebar(true)}><Menu size={21} /></button>
          <span className="w-10"><Mascot index={agent} /></span>
          <div className="min-w-0 flex-1">
            <button className="flex items-center gap-1.5 text-lg font-bold tracking-tight" onClick={() => setPanel(!panel)}>
              {agents[agent][0]} <ChevronDown size={17} className="text-stone-400" />
            </button>
            <p className="truncate text-[13px] text-stone-500">{agents[agent][1]} · {STATUS[agent]}</p>
          </div>
          <button aria-label="Pin this chat" title="Pin this chat"
            onClick={() => { const next = { ...active, pinned: !active.pinned }; setThreads((ts) => ts.map((t) => (t.id === active.id ? next : t))); persist(next) }}
            className={`grid size-10 place-items-center rounded-xl hover:bg-[#f3efe6] ${active.pinned ? 'text-[#fa4e23]' : ''}`}><Pin size={18} /></button>
          <button aria-label="Toggle activity panel" title="Needs your yes, matches, money"
            onClick={() => setPanel(!panel)} className="relative grid size-10 place-items-center rounded-xl hover:bg-[#f3efe6]">
            <PanelRight size={19} />
            {pending.length > 0 && <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-[#fa4e23] text-[11px] font-bold text-white">{pending.length}</span>}
          </button>
        </header>

        <div ref={feed} role="log" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto flex max-w-[860px] flex-col gap-5">
            {active.turns.length === 0 && (
              <div className="pt-6 sm:pt-14">
                <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-[#cd3912]">{judgeMode ? 'Judge workspace · simulated, nothing saved' : 'Your personal AI team'}</p>
                <h1 className="!mt-3 !text-[clamp(38px,5vw,68px)] !leading-[1.02]">Hello, <em>{firstName}.</em></h1>
                <p className="mt-4 max-w-[34em] text-lg leading-relaxed text-stone-600">
                  {knownMemory.length
                    ? `Your team knows ${knowledge.business || knowledge.offer}${knowledge.location ? ` in ${knowledge.location}` : ''} and is already working. Ask for customers, a draft, pricing, or a decision.`
                    : 'Tell your team about your business once, then ask for customers, suppliers, drafts, pricing or records. Any business works.'}
                </p>
                <div className="mt-7 flex flex-wrap gap-2.5">
                  {suggestions.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-[#191815]/20 bg-white px-4 py-2.5 font-medium shadow-sm transition hover:border-[#fa4e23] hover:text-[#fa4e23]">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {active.turns.map((turn, n) => (
              <div key={n} className="flex flex-col gap-3">
                <div className="ml-auto max-w-[85%] rounded-[22px] rounded-br-md bg-[#23403a] px-5 py-3.5 text-[17px] leading-relaxed text-white sm:max-w-[70%]">{turn.q}</div>
                <div className="flex max-w-[92%] items-start gap-3 sm:max-w-[82%]">
                  <span className="mt-1 w-9 shrink-0"><Mascot index={turn.i} /></span>
                  <div className="rounded-[22px] rounded-tl-md bg-[#f3efe6] px-5 py-4">
                    <strong className="mb-1 block text-[13px] uppercase tracking-[0.12em] text-[#cd3912]">{agents[turn.i][0]}</strong>
                    <p className="whitespace-pre-line !text-[17px] !leading-relaxed">{turn.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 pb-4 sm:px-8 sm:pb-6">
          <div className="mx-auto max-w-[860px]">
            {active.turns.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-[#191815]/15 bg-white px-3.5 py-1.5 text-sm font-medium hover:border-[#fa4e23] hover:text-[#fa4e23]">{s}</button>
                ))}
              </div>
            )}
            <p className="pb-2 text-center text-[13px] text-stone-500">
              {judgeMode ? 'Judge workspace · your entered business · simulated matches, nothing saved' : 'Simulated matches are labelled · nothing moves without your yes'}
            </p>
            {error && <p role="alert" className="pb-2 text-center text-sm font-medium text-red-700">{error}</p>}
            {voice && (
              <div className="mb-3 rounded-3xl border border-[#191815]/10 bg-white p-4 shadow-sm">
                <TinyAsrVoice lang="en" onTranscript={(t) => setText(t)} onFallback={browserVoice} />
              </div>
            )}
            <form className="rounded-[28px] border border-[#191815]/15 bg-white p-3 shadow-[0_18px_50px_-24px_rgba(25,24,21,0.45)]"
              onSubmit={(e) => { e.preventDefault(); send(text) }}>
              <textarea aria-label={`Message ${agents[agent][0]}`} value={text} rows={2} maxLength={2000}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text) } }}
                placeholder={`Message ${agents[agent][0]}… ask for customers, a draft, pricing, anything`}
                className="w-full resize-none bg-transparent px-3 pt-2 text-[17px] font-normal outline-none placeholder:text-stone-400" />
              <div className="flex items-center gap-1.5 px-1">
                <button type="button" aria-label="Tools" title="Tools: approvals, matches, money, trace"
                  onClick={() => setPanel(!panel)} className="flex items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-[#f3efe6]"><Plus size={18} /> Tools</button>
                <span className="hidden items-center gap-1.5 rounded-full bg-[#f3efe6] px-3 py-1.5 text-[13px] font-semibold text-stone-600 sm:inline-flex">
                  <BadgeCheck size={14} className="text-[#cd3912]" /> Approval before commitment
                </span>
                <div className="ml-auto flex items-center gap-1.5">
                  <button type="button" aria-label="Attach" title="Attachments are not live yet; paste text instead"
                    onClick={() => setError('Attachments are not live yet. Paste the text and your team will read it.')}
                    className="grid size-10 place-items-center rounded-full hover:bg-[#f3efe6]"><Paperclip size={18} /></button>
                  <button type="button" aria-label="Speak with TinyASR on-device voice" aria-pressed={voice}
                    title="TinyASR on-device voice"
                    onClick={() => setVoice(!voice)}
                    className={`grid size-10 place-items-center rounded-full ${voice ? 'bg-[#fa4e23] text-white' : 'hover:bg-[#f3efe6]'}`}><Mic size={18} /></button>
                  <button disabled={!text.trim()} aria-label="Send message"
                    className="grid size-11 place-items-center rounded-full bg-[#23403a] text-white transition disabled:opacity-35"><ArrowUp size={19} /></button>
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
            <h2 className="!text-[22px]">Your business, <em>at work.</em></h2>
            <button aria-label="Close panel" onClick={() => setPanel(false)} className="grid size-9 place-items-center rounded-xl hover:bg-white"><X size={18} /></button>
          </div>

          <section className="px-5 py-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#cd3912]">Needs your yes {pending.length > 0 && `· ${pending.length}`}</p>
            {pending.length === 0
              ? <p className="mt-2 text-[15px] leading-relaxed text-stone-600">All caught up. Drafts and deals wait here for your yes, never sent or spent without it.</p>
              : pending.map((item) => (
                <div key={item.id} className="mt-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#191815]/10">
                  <p className="font-bold">{item.product}</p>
                  <p className="mt-1 text-sm text-stone-600">{item.quantity.toLocaleString('en-IN')} units · best safe {money(offer(item as any))} each · total {money(offer(item as any) * item.quantity)} · you save {money(saving(item as any))}</p>
                  <p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-stone-400">Simulated offer · no real order</p>
                  <div className="mt-3 flex gap-2">
                    <button disabled={busy} onClick={() => decide(item, 'Approved')} className="btn black !h-10 flex-1 !text-sm">Yes, approve</button>
                    <button disabled={busy} onClick={() => decide(item, 'Declined')} className="btn outlineBtn !h-10 flex-1 !text-sm">Decline</button>
                  </div>
                </div>
              ))}
          </section>

          <section className="border-t border-[#191815]/10 px-5 py-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Business memory</p>
            {knownMemory.length ? knownMemory.map(([label, value]) => (
              <p key={label} className="mt-2 text-[15px]"><span className="font-semibold">{label}:</span> {value} <span className="text-[12px] font-bold uppercase text-emerald-700">you told us</span></p>
            )) : <p className="mt-2 text-[15px] leading-relaxed text-stone-600">Not told yet. Tell your team about your business in chat, or open your team page to add your story. Unknown facts are asked, never invented.</p>}
            {!judgeMode && <a href="/agent-flow" className="mt-3 inline-block font-semibold text-[#cd3912] underline underline-offset-4">Open your team page</a>}
          </section>

          <section className="border-t border-[#191815]/10 px-5 py-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Supply and demand</p>
            {intents.length ? intents.map((i) => (
              <p key={i.side + i.what} className="mt-2 text-[15px] leading-relaxed">
                <span className="font-bold uppercase text-[#cd3912]">{i.side}</span> · <span className="font-semibold">{i.what}</span><br />
                <span className="text-stone-600">{i.detail} ({i.status.replace('_', ' ')})</span>
              </p>
            )) : <p className="mt-2 text-[15px] leading-relaxed text-stone-600">Your offers and needs appear here as your team learns them.</p>}
            <p className="mt-2 text-sm text-stone-500">{matchesNote || 'No live matches yet. Matches appear only when real buyers and suppliers join; the team never invents people.'}</p>
          </section>

          <section className="border-t border-[#191815]/10 px-5 py-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Money</p>
            <p className="mt-2 text-[15px] leading-relaxed">{moneyNote || (savedPaise > 0 ? `Saved so far ${money(savedPaise)} on approved deals, against your own ceiling.` : 'No completed deals yet, so no savings are claimed. Records build as work completes.')}</p>
          </section>

          <section className="border-t border-[#191815]/10 px-5 py-4 pb-8">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-stone-500">Agent trace</p>
            {agents.map(([agentName, job], i) => (
              <button key={agentName} onClick={() => setAgent(i)} className="mt-2.5 flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-white">
                <span className="w-8 shrink-0"><Mascot index={i} /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{agentName}</span>
                <span className="block truncate text-[13px] text-stone-500">{job}</span></span>
                <span className="text-[11px] font-bold uppercase tracking-wide text-stone-400">{STATUS[i]}</span>
              </button>
            ))}
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-stone-500"><CircleHelp size={16} className="mt-0.5 shrink-0" /> Every price check and decision is recorded. Simulated parts stay labelled simulated.</p>
          </section>
        </aside>
      )}
    </div>
  )
}
