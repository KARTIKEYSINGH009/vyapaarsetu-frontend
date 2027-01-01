'use client'
import Onboarding from './Onboarding'
import { brief, type Business } from '@/lib/business'
import { specialists } from '@/lib/intent'
import type { Thread } from '@/lib/chat-state'
import MediaInput from './MediaInput'
import Snow from './Snow'
import { useState, useRef, useEffect } from 'react'
import { variance, type Order as Item } from '@/lib/procurement'
import Sourcing, { summary, download } from './Sourcing'
import {
  ArrowRight,
  ArrowUp,
  PanelLeft,
  PanelRight,
  Globe,
  Blocks,
  Menu,
  SquarePen,
  Pin,
  MessageCircle,
  ListChecks,
  House,
  ChevronDown,
  Boxes,
  Check,
  ChevronRight,
  Mic,
  Package,
  Plus,
  Search,
  X,
} from 'lucide-react'
import VoiceInput from './VoiceInput'
import Chat, { answer } from './Chat'
import Theme from './Theme'
import { agents } from './agents'
import { offer, money, saving } from './math'
import { Brand } from './Home'
import { request } from './request'
import Mascot from './Mascot'
function Voice({ fill }: { fill: (s: string) => void }) {
  const [listening, set] = useState(false),
    [msg, warn] = useState('')
  const current = useRef<{ abort: () => void } | null>(null)
  useEffect(() => () => current.current?.abort(), [])
  function start() {
    if (listening) {
      current.current?.abort()
      return
    }
    const w = window as Window & { SpeechRecognition?: any; webkitSpeechRecognition?: any }
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition)
      return warn('Voice input is unavailable in this browser. Type the request instead.')
    const input = new Recognition()
    current.current = input
    input.lang = localStorage.getItem('vs-language') === 'hi' ? 'hi-IN' : 'en-IN'
    input.onresult = (e: { results: { transcript: string }[][] }) =>
      fill(e.results[0][0].transcript.slice(0, 90))
    input.onend = () => set(false)
    input.onerror = () => warn('Could not hear you. Try again or type the request.')
    warn('')
    set(true)
    try {
      input.start()
    } catch {
      set(false)
      warn('Microphone not available.')
    }
  }
  return (
    <>
      <button
        type="button"
        className={`absolute bottom-3 right-3 p-1 rounded-full ${listening ? 'bg-red-100 text-red-700' : ''}`}
        aria-label="Dictate request"
        onClick={start}
      >
        <Mic size={20} />
      </button>
      <span role="status" className="absolute top-full left-0 text-xs">
        {listening ? 'Listening for your request…' : msg}
      </span>
    </>
  )
}
export default function Board({
  name: accountName,
  initialProfile,
  contact,
  initial,
  remembered,
  notes = '',
  revision = null,
  sample = false,
}: {
  name: string
  initialProfile?: Business
  contact?: string
  initial: Item[]
  remembered?: Thread[]
  notes?: string
  revision?: string | null
  sample?: boolean
}) {
  const [profile, store] = useState(initialProfile),
    [editing, edit] = useState(!sample && !initialProfile)
  const name = profile?.name || accountName
  useEffect(() => {
    if (sample && new URLSearchParams(location.search).has('onboard')) edit(true)
  }, [sample])
  const [rows, setRows] = useState(initial),
    [query, search] = useState(''),
    [id, open] = useState(''),
    [product, fill] = useState(''),
    [error, warn] = useState(''),
    [busy, set] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const row = rows.find((r) => r.id === id)
  const pending = rows.filter((r) => r.status === 'Review'),
    approved = rows.filter((r) => r.status === 'Approved')
  function show(item: string) {
    warn('')
    fill('')
    open(item)
    modal.current?.showModal()
  }
  async function perform(fn: () => Promise<void>) {
    set(true)
    warn('')
    try {
      await fn()
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      set(false)
    }
  }
  function decide(status: 'Approved' | 'Declined') {
    if (!row) return
    perform(async () => {
      if (!sample) await request({ action: 'decide', id, status })
      setRows(rows.map((r) => (r.id === id ? { ...r, status } : r)))

      search('')
    })
  }
  const empty = (agent = 2, order = ''): Thread => ({ agent, order, turns: [], pinned: false })
  const [threads, change] = useState(remembered || [empty()]),
    [active, pick] = useState((remembered?.length || 1) - 1),
    [collapsed, collapse] = useState(false),
    [panel, view] = useState(''),
    [text, write] = useState(''),
    [tools, enable] = useState<Record<string, boolean>>({}),
    [uid, identify] = useState(''),
    [url, browse] = useState(''),
    [notice, tell] = useState(''),
    [payment, link] = useState('')
  const [media, attach] = useState<{ label: string; images: string[] } | null>(null)
  const [live, allow] = useState(false)
  const [preferences, remember] = useState(notes)
  const rev = useRef(revision),
    lastSaved = useRef({ threads, preferences })
  const serial = useRef(Promise.resolve())
  const [saveState, saved] = useState('Private history')
  useEffect(() => {
    if (
      sample ||
      busy ||
      (lastSaved.current.threads === threads && lastSaved.current.preferences === preferences)
    )
      return
    const timer = setTimeout(() => {
      saved('Saving…')
      serial.current = serial.current.then(async () => {
        try {
          const result = await request({
            action: 'remember',
            preferences,
            revision: rev.current,
            threads: threads.slice(-40).map((t) => ({ ...t, turns: t.turns.slice(-60) })),
          })
          rev.current = result.revision
          lastSaved.current = { threads, preferences }
          saved('Chats saved')
        } catch (e) {
          saved(e instanceof Error ? e.message : 'Chat changes not saved')
        }
      })
    }, 300)
    return () => clearTimeout(timer)
  }, [threads, busy, sample, preferences])
  const feed = useRef<HTMLDivElement>(null)
  const thread = threads[active],
    agent = thread.agent,
    selected = rows.find((r) => r.id === thread.order),
    context = selected || rows[0] || { quantity: 500, product: 'Cotton fabric supply', paise: 12000 }
  useEffect(() => {
    if (sample) write(new URLSearchParams(location.search).get('brief')?.slice(0, 3500) || '')
    if (innerWidth < 900) collapse(true)
    if (!sample)
      request({ action: 'service', tool: 'status' })
        .then((r) => {
          enable(r.tools)
          identify(r.userId)
        })
        .catch(() => warn('Services unavailable. Guided mode enabled.'))
  }, [sample])
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [thread, active, busy])
  function update(patch: Partial<Thread>) {
    change((all) => all.map((t, i) => (i === active ? { ...t, ...patch } : t)))
  }
  function openPanel(p: string) {
    view(p)
    if (innerWidth < 900) collapse(true)
    warn('')
    tell('')
    link('')
  }
  function start(i = 2, order = '') {
    if (busy) return
    attach(null)
    change([...threads, empty(i, order)])
    pick(threads.length)
    openPanel(order ? 'Quote' : '')
    write('')
    search('')
  }
  function local(q: string, specialist: number) {
    if (
      profile &&
      /my business|my profile|my target|my margin|my goal|my budget|remember about me/i.test(q)
    )
      return brief(profile) + '\n' + preferences
    if (/my preferences|remember about me/i.test(q))
      return preferences || 'Add business preferences in Account.'
    if (!sample && !/summary|my business|my requests|my matches/i.test(q)) {
      const record = selected || rows[0]
      if (!record)
        return 'Start with New request. Tell the team whether you need customers, suppliers, partners or help with a business task.'
      if (/draft|write|negotiat|discount|lower|email|message/i.test(q))
        return `Draft for review · not sent\nHello, I run a business and I am looking at ${record.product}. Could we discuss fit, price, timing and next steps? ${preferences}`
      if (/quality|risk|checklist/i.test(q))
        return 'Verify identity and bank details independently, agree quality and timing, and confirm full costs and responsibilities in writing.'
      if (/bridge|connect|both sides/i.test(q))
        return 'Moss connects supply with demand. Tell us what you offer and what you need, and the team will look for the other side.'
      return `${record.product} · ${record.quantity} units · ${record.status}\nBudget: ${money(record.paise * record.quantity)}\n${summary(record)}`
    }
    if (/summary|my business|my requests|my matches/i.test(q))
      return `You have ${rows.length} requests. ${pending.length} await approval, ${approved.length} are approved and ${rows.length - pending.length - approved.length} were declined. Approved value difference ${money(approved.reduce((sum, r) => sum + (sample ? saving(r) : variance(r)), 0))} ${sample ? 'in this simulation' : 'against your stated limits'}.`
    if (/draft|write|message|email|whatsapp/i.test(q))
      return `Here’s a draft for ${context.product}:\n\nHello, I run a business and this looks like a good fit. Could we discuss price, timing and the next step? Please list any extra charges separately.\n\nNothing has been sent.`
    if (/checklist|quality|inspect/i.test(q))
      return 'Before committing, verify the match, agree quality and timing, and get the full price and responsibilities in writing.'
    if (/profit|margin/i.test(q))
      return `Start with your selling price and subtract ${money(offer(context))} per unit, packaging, fees and fulfilment. Divide that profit by your selling price for your margin.`
    return answer(q, specialist, context)
  }
  async function send(value: string) {
    const q =
      (value.trim() || (media ? 'Describe this attachment.' : '')) +
      (media ? '\nAttachment: ' + media.label : '')
    if (!q || busy) return
    const readPage = !!(
      live &&
      tools.chat &&
      tools.browser &&
      /https:\/\//.test(q) &&
      window.confirm(
        'Read the first HTTPS link using Obscura and save evidence? Cancel to send the message without browsing.',
      )
    )
    write('')
    const [routed] = specialists(q, agent)
    const turns = [...thread.turns, { q, a: '' }]
    update({ turns, agent: routed })
    if (innerWidth >= 900 && /compare|saving|quote|freight|cost/i.test(q)) openPanel('Quote')
    set(true)
    warn('')
    attach(null)
    let a = media
      ? 'The attachment could not be analyzed. Check your vision model connection.'
      : local(q, routed)
    try {
      if (live && tools.chat) {
        const messages = turns
          .slice(-5)
          .flatMap((t) => [
            { role: 'user', content: t.q },
            ...(t.a ? [{ role: 'assistant', content: t.a.slice(0, 4000) }] : []),
          ])
        a = (
          await request({
            action: 'service',
            tool: 'chat',
            messages,
            agent: routed,
            readPage,
            preferences,
            images: media?.images,
            id: selected?.id || rows[0]?.id,
          })
        ).text
      }
    } catch (e) {
      a =
        (e instanceof Error ? e.message : 'Live service unavailable.') + '\nGuided response:\n' + a
    } finally {
      update({ turns: [...thread.turns, { q, a }] })
      set(false)
    }
  }
  const services = [
    ['chat', 'Business chat', 'OpenAI compatible'],
    ['browser', 'Agent browser', 'Obscura open source'],
    ['voice', 'Voice', 'TinyASR first · Whisper fallback'],
    ['whatsapp', 'WhatsApp drafts', 'wa.me · you tap send'],
    ['email', 'Email', 'Brevo send · Gmail read'],
    ['payment', 'Payments', 'Human only'],
  ]
  function run(tool: string) {
    perform(async () => {
      if (tool === 'browser') {
        const url = prompt('HTTPS link for Obscura to research')
        if (!url || !confirm('Approve read-only Obscura research and evidence saving?')) return
        const r = await request({ action: 'service', tool, url, task: 'Research suppliers, customers and evidence for this business.', confirm: true })
        tell(r.text || 'Evidence saved for approval.')
        return
      }
      if (tool === 'email') {
        const to = prompt('Recipient email'), subject = prompt('Email subject'), body = prompt('Email message')
        if (!to || !subject || !body) return
        const draft = await request({ action: 'service', tool: 'emailDraft', to, subject, body })
        if (!confirm('Draft saved. Approve and send this email now?')) return tell(draft.text)
        const sent = await request({ action: 'service', tool: 'emailSend', draftId: draft.draftId, confirm: true })
        return tell(sent.text)
      }
      if (tool === 'whatsapp') {
        const phone = prompt('WhatsApp number with country code'), body = prompt('Message draft')
        if (!phone || !body) return
        const r = await request({ action: 'service', tool: 'whatsappDraft', phone, body })
        tell(r.text)
        link(r.url || '')
        return
      }
      tell('Use the microphone for TinyASR/browser voice. Whisper is fallback for approved recordings.')
    })
  }
  const items = [
    ['Chat', House],
    ['Requests', Boxes],
    ['Approvals', ListChecks],
    ['Browser', Globe],
    ['Services', Blocks],
  ] as const
  if (editing)
    return (
      <Onboarding
        initial={profile}
        name={name}
        email={contact || ''}
        sample={sample}
        close={() => edit(false)}
        done={(b) => {
          store(b)
          edit(false)
          view('')
        }}
      />
    )
  return (
    <main className={`studio ${collapsed ? 'fold' : ''} ${panel ? 'split-open' : ''}`}>
      <div className="rail">
        <button
          title="Toggle sidebar"
          onClick={() => {
            if (panel && innerWidth <= 1130) view('')
            collapse(!collapsed)
          }}
        >
          <PanelLeft />
        </button>
        {items.map(([label, Icon]) => (
          <button
            key={label}
            title={label}
            aria-label={label}
            aria-pressed={label === (panel || 'Chat')}
            onClick={() => openPanel(label === 'Chat' ? '' : label)}
          >
            <Icon />
          </button>
        ))}
        <div className="mt-auto">
          <Theme dashboard />
        </div>
        <button title="Account" className="avatar" onClick={() => openPanel('Account')}>
          {name[0].toUpperCase()}
        </button>
      </div>
      <aside className="library">
        <div className="flex items-center justify-between mb-6">
          <Brand />
          <button className="lg:hidden" title="Hide sidebar" onClick={() => collapse(true)}>
            <X size={18} />
          </button>
        </div>
        <button onClick={() => start()}>
          <SquarePen />
          New chat
        </button>
        <button onClick={() => show('new')}>
          <Plus />
          New request
        </button>
        <button onClick={() => openPanel('Team')}>
          <span className="w-8 -mx-1">
            <Mascot index={agent} />
          </span>
          {agents[agent][0]}
          <ChevronRight className="ml-auto" />
        </button>
        <label className="searchbox">
          <Search />
          <input
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search this session"
          />
        </label>
        {[true, false].map((pinned) => (
          <div key={String(pinned)}>
            <small>{pinned ? 'Pinned' : 'Recent chats'}</small>
            {threads.map((t, i) => {
              const title =
                t.turns[0]?.q ||
                rows.find((r) => r.id === t.order)?.product ||
                agents[t.agent][0] + ' chat'
              return t.pinned === pinned && title.toLowerCase().includes(query.toLowerCase()) ? (
                <button
                  key={i}
                  disabled={busy}
                  aria-pressed={active === i}
                  onClick={() => {
                    attach(null)
                    pick(i)
                    openPanel('')
                    write('')
                  }}
                >
                  <MessageCircle />
                  <span className="truncate">{title}</span>
                </button>
              ) : null
            })}
            {pinned && !threads.some((t) => t.pinned) && (
              <div className="text-xs opacity-60 px-3">Pin a chat to keep it here.</div>
            )}
          </div>
        ))}
        <small>Business requests</small>
        {rows
          .filter((r) => r.product.toLowerCase().includes(query.toLowerCase()))
          .map((r) => (
            <button disabled={busy} key={r.id} onClick={() => start(agent, r.id)}>
              <Package />
              <span className="truncate">{r.product}</span>
            </button>
          ))}
        <div className="mt-auto pt-8 text-xs text-[var(--muted)]">
          {sample ? 'Sample workspace' : 'Private workspace'} ·{' '}
          {sample ? 'Temporary chats' : saveState}
        </div>
      </aside>
      <section className="talk">
        <div className="bar">
          <button className="mobile-menu" onClick={() => collapse(!collapsed)} title="Menu">
            <Menu />
          </button>
          <button className="flex items-center gap-2" onClick={() => openPanel('Team')}>
            <span className="w-10">
              <Mascot index={agent} />
            </span>
            <b>{agents[agent][0]}</b>
            <ChevronDown size={16} />
          </button>
          <div className="ml-auto flex gap-4">
            <button
              title="Pin chat"
              aria-pressed={thread.pinned}
              onClick={() => update({ pinned: !thread.pinned })}
            >
              <Pin fill={thread.pinned ? 'currentColor' : 'none'} />
            </button>
            <button title="Business requests" onClick={() => openPanel('Requests')}>
              <ListChecks />
            </button>
            <button title="Toggle work view" onClick={() => openPanel(panel ? '' : 'Browser')}>
              <PanelRight />
            </button>
          </div>
        </div>
        <div ref={feed} className="transcript" role="log">
          {!thread.turns.length ? (
            <div className="welcome">
              <div className="w-40 mx-auto">
                <Mascot index={agent} />
              </div>
              <h1>
                {selected ? selected.product : `Hi ${name.split(' ')[0]}, what’s on your list?`}
              </h1>
              <p>
                {selected
                  ? `Let’s look at your ${selected.quantity} units together.`
                  : profile && agent === 2
                    ? `For ${profile.business}, let’s focus on ${profile.priority.toLowerCase()} across customers, suppliers and partners.`
                    : agents[agent][2]}
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {[
                  ['Find customers', 'Find suppliers', 'Draft a message'],
                  ['Draft a message', 'Follow up', 'Find partners'],
                  ['Find customers', 'Find suppliers', 'Do a business task'],
                  ['How does the bridge work?', 'Connect both sides', 'Find partners'],
                  ['Check hidden costs', 'Quality checklist', 'Compare matches'],
                  ['Check the maths', 'Check margin', 'Compare matches'],
                ][agent].map((q) => (
                  <button key={q} className="chip" onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            thread.turns.map(({ q, a }, i) => (
              <div key={i} className="exchange">
                <div>{q}</div>
                <div>{a || 'Thinking…'}</div>
              </div>
            ))
          )}
        </div>
        <div className="compose-zone">
          <div className="text-xs text-center mb-2 text-[var(--muted)]">
            {live && tools.chat ? 'AI chat' : sample ? 'Guided demo' : 'Guided mode'} ·{' '}
            {selected || (!sample && rows.length) ? 'Request' : 'Example'}:{' '}
            <button className="font-semibold text-[var(--accent)]" onClick={() => openPanel('Quote')}>
              {context.product}
            </button>{' '}
            {sample ? '· Simulated matches' : '· Business records'}
          </div>
          {error && (
            <div role="alert" className="text-sm text-red-600">
              {error}
            </div>
          )}
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault()
              send(text)
            }}
          >
            <Snow />
            {media && (
              <button type="button" onClick={() => attach(null)} className="chip mb-2">
                {media.label} ×
              </button>
            )}
            <textarea
              placeholder={`Message ${agents[agent][0]}…`}
              value={text}
              maxLength={3500}
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  send(text)
                }
              }}
            />
            <div className="flex gap-4 items-center">
              <button type="button" title="New business request" onClick={() => show('new')}>
                <Plus />
              </button>
              <button
                type="button"
                className="mr-auto text-sm"
                onClick={() => openPanel('Services')}
              >
                Tools
              </button>
              <MediaInput
                enabled={live && !!tools.chat}
                attach={attach}
                warn={warn}
                fill={write}
                voice={!!tools.voice}
              />
              <VoiceInput fill={write} warn={warn} live={tools.voice} />
              <button
                className="send"
                aria-label="Send"
                disabled={(!text.trim() && !media) || busy}
              >
                <ArrowUp />
              </button>
            </div>
          </form>
        </div>
      </section>
      {panel && (
        <section className="work">
          <div className="bar">
            <strong>{panel === 'Browser' ? 'Agent browser · Obscura' : panel}</strong>
            <button className="ml-auto" aria-label="Close work view" onClick={() => openPanel('')}>
              <X />
            </button>
          </div>
          <div className="work-body">
            {panel === 'Team' &&
              agents.map(([label, job], i) => (
                <button
                  className="entry"
                  disabled={busy}
                  key={label}
                  onClick={() => start(i, thread.order)}
                >
                  <span className="w-20">
                    <Mascot index={i} />
                  </span>
                  <span>
                    <b>{label}</b>
                    <br />
                    {job}
                  </span>
                </button>
              ))}
            {panel === 'Account' && (
              <>
                <h3>{name}</h3>
                {profile && (
                  <div className="my-4 text-sm">
                    <b>{profile.business}</b>
                    <div>{brief(profile)}</div>
                  </div>
                )}
                <button className="chip my-4" disabled={busy} onClick={() => edit(true)}>
                  {profile ? 'Edit business profile' : 'Try business onboarding'}
                </button>
                <p>
                  {sample
                    ? 'This demo is temporary. Sign up to save your business workspace.'
                    : 'Requests and decisions are private to your account.'}
                </p>
                {sample ? (
                  <a className="btn black mt-5" href="/signup">
                    Sign up
                  </a>
                ) : (
                  <button
                    className="chip mt-5"
                    onClick={() =>
                      perform(async () => {
                        await request({ action: 'logout' })
                        if ((await (await fetch('/workspace')).json()).google) {
                          const { signOut } = await import('next-auth/react')
                          await signOut({ redirect: false })
                        }
                        location.replace('/')
                      })
                    }
                  >
                    Log out
                  </button>
                )}
                <label className="field my-5">
                  Business preferences
                  <textarea
                    className="border rounded-xl p-3 w-full"
                    value={preferences}
                    maxLength={1000}
                    onChange={(e) => remember(e.target.value)}
                    placeholder="City, customers, suppliers, terms, priorities…"
                  />
                </label>
                <div className="text-sm">
                  Shared with the model when you use AI chat. Avoid sensitive details.{' '}
                  {sample ? 'Temporary demo' : saveState}
                </div>
                <button
                  className="chip mt-4"
                  onClick={() =>
                    download(
                      'workspace.json',
                      JSON.stringify(
                        { name, profile, preferences, requests: rows, threads },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  Export workspace
                </button>
                <a className="block mt-6 font-semibold text-[var(--accent)]" href="/">
                  Back to home
                </a>
              </>
            )}
            {['Approvals', 'Requests'].includes(panel) && (
              <>
                <button className="btn black mb-5" onClick={() => show('new')}>
                  New request <Plus size={16} />
                </button>
                <p>
                  {pending.length} awaiting review ·{' '}
                  {money(approved.reduce((sum, r) => sum + (sample ? saving(r) : variance(r)), 0))}{' '}
                  {sample ? 'simulated value difference' : 'below approved limits'}
                </p>
                {(panel === 'Approvals' ? pending : rows).map((r) => (
                  <button
                    key={r.id}
                    disabled={busy}
                    className="entry"
                    onClick={() => start(agent, r.id)}
                  >
                    <Package />
                    <span>
                      <b>{r.product}</b>
                      <br />
                      {r.status === 'Approved'
                        ? r.ledger?.events.at(-1)?.label || r.status
                        : r.status}{' '}
                      · {r.quantity} units
                    </span>
                    <ChevronRight className="ml-auto" />
                  </button>
                ))}
              </>
            )}
            {panel === 'Browser' && (
              <>
                {url ? (
                  <>
                    <iframe
                      className="w-full h-[65dvh] rounded-xl"
                      title="Obscura evidence view"
                      referrerPolicy="no-referrer"
                      sandbox="allow-scripts allow-same-origin allow-forms"
                      src={url}
                    />
                    <button className="chip" onClick={() => browse('')}>
                      Dismiss live view
                    </button>
                  </>
                ) : (
                  <div className="welcome">
                    <div className="mini-browser">
                      <Globe size={54} />
                    </div>
                    <h3>Where should we work?</h3>
                    <p>
                      {tools.browser
                        ? 'Give Obscura an HTTPS link. It researches read-only and saves evidence for your approval.'
                        : 'Obscura is not connected yet. Host it and add its endpoint; no fake browsing.'}
                    </p>
                    {tools.browser && (
                      <button
                        disabled={busy}
                        className="btn black mt-6"
                        onClick={() =>
                          perform(async () =>
                            run('browser'),
                          )
                        }
                      >
                        Research with Obscura
                      </button>
                    )}
                    <button className="chip mt-5" onClick={() => openPanel('Quote')}>
                      Open matches
                    </button>
                  </div>
                )}
              </>
            )}
            {panel === 'Services' && (
              <>
                <p>Workspace connections</p>
                <div className="text-sm my-3">
                  TinyASR voice stays on this device first. Whisper, Obscura and email run only after your approval. WhatsApp drafts open wa.me for you to send from your own number.
                </div>
                {tools.chat && (
                  <label className="flex gap-3 py-4">
                    <input
                      type="checkbox"
                      checked={live}
                      onChange={(e) => {
                        allow(e.target.checked)
                        attach(null)
                      }}
                    />
                    Enable AI for this tab, including sharing your business brief,
                    preferences, attached frames and the displayed request’s matches.
                  </label>
                )}
                <p>
                  Connected tools share a daily limit of 100 requests per account, resetting at
                  midnight UTC. Failed calls may count.
                </p>
                {services.map(([key, title, provider]) => (
                  <div key={key} className="entry">
                    <span>
                      <b>{title}</b>
                      <br />
                      {provider}
                    </span>
                    <span className="ml-auto text-xs">
                      {key === 'whatsapp' ? 'Draft ready' : tools[key] ? 'Connected' : 'Not connected'}
                    </span>
                    {['browser','email','whatsapp'].includes(key) && <button className="chip" disabled={busy} onClick={() => run(key)}>Use</button>}
                  </div>
                ))}
                {uid && <div className="mt-4 text-sm break-all">Account ID: {uid}</div>}
              </>
            )}
            {panel === 'Quote' && (
              <>
                {!sample ? (
                  <>
                    <small>Partner replies</small>
                    <h3>{(selected || rows[0])?.product || 'New request'}</h3>
                    <p className="whitespace-pre-line my-6">
                      {selected || rows[0]
                        ? summary(selected || rows[0])
                        : 'Add a request and ask the team to find matches.'}
                    </p>
                  </>
                ) : (
                  <>
                    <small>Simulated comparison</small>
                    <h3 className="mt-4">{context.product}</h3>
                    <p>
                      {context.quantity} units · {money(context.paise)} maximum each
                    </p>
                    {[
                      ['Closest match', offer(context)],
                      ['Local partner', Math.round(context.paise * 0.98)],
                      ['Blocked match', Math.round((context.paise * 154) / 150)],
                    ].map(([label, price]) => (
                      <div className="entry" key={label}>
                        {label}
                        <b className="ml-auto">{money(Number(price))}</b>
                      </div>
                    ))}
                    <div className="my-6 font-semibold text-2xl">
                      {money(saving(context))} value difference
                    </div>
                  </>
                )}
                <button
                  className="btn black"
                  onClick={() => show(selected?.id || rows[0]?.id || 'new')}
                >
                  {selected || rows.length
                    ? sample
                      ? 'Review request'
                      : 'Matches and tracking'
                    : 'New request'}
                </button>
                {selected && (
                  <div className="grid gap-3 mt-6">
                    {services.slice(3).map(([key, label]) => (
                      <button
                        className="chip"
                        disabled={
                          busy ||
                          !tools[key] ||
                          (key === 'payment' && selected.status !== 'Approved')
                        }
                        key={key}
                        onClick={() => run(key)}
                      >
                        {label}
                        {!tools[key]
                          ? ' · Not connected'
                          : key === 'payment' && selected.status !== 'Approved'
                            ? ' · Approval needed'
                            : ''}
                      </button>
                    ))}
                    {payment && (
                      <a href={payment} target="_blank" rel="noreferrer">
                        Open test link
                      </a>
                    )}
                  </div>
                )}
              </>
            )}
            {notice && <p role="status">{notice}</p>}
            {error && <p role="alert">{error}</p>}
          </div>
        </section>
      )}
      <dialog
        ref={modal}
        onCancel={(e) => {
          if (busy) e.preventDefault()
        }}
        onClose={() => open('')}
        aria-label="Business request"
      >
        <div className="p-6 sm:p-9">
          <div className="flex justify-between mb-6 items-center">
            <small>{sample ? 'Simulated matches' : 'Business request'}</small>
            <button disabled={busy} onClick={() => modal.current?.close()} aria-label="Close">
              <X />
            </button>
          </div>
          {id === 'new' && (
            <form
              className="space-y-6"
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                const item = {
                  product: product.trim(),
                  quantity: Number(data.get('quantity')),
                  paise: Math.round(Number(data.get('price')) * 100),
                }
                if (!item.product) return warn('Enter a business request.')
                perform(async () => {
                  const next = sample
                    ? crypto.randomUUID()
                    : (await request({ action: 'buy', ...item })).id
                  setRows([{ ...item, id: next, status: 'Review' }, ...rows])
                  change([...threads, empty(agent, next)])
                  pick(threads.length)
                  openPanel('Quote')
                  search('')
                  open(next)
                })
              }}
            >
              <h3>New request</h3>
              <label className="field relative">
                What should the team find or do?
                <input
                  className="pr-12!"
                  value={product}
                  onChange={(e) => fill(e.target.value)}
                  maxLength={90}
                  required
                  placeholder="Customers for my bakery"
                />
                <Voice fill={fill} />
              </label>
              <div className="grid grid-cols-2 gap-4 pt-5">
                <label className="field">
                  Quantity or target
                  <input
                    name="quantity"
                    min={1}
                    max={1000000}
                    type="number"
                    required
                    placeholder="25"
                  />
                </label>
                <label className="field">
                  Budget or value ₹ each
                  <input
                    name="price"
                    type="number"
                    step="0.01"
                    min="1"
                    max="1000000"
                    required
                    placeholder="450.00"
                  />
                </label>
              </div>
              <button className="btn orange w-full" disabled={busy}>
                {busy ? 'Saving…' : sample ? 'Find matches' : 'Create request'}{' '}
                <ArrowRight size={18} />
              </button>
            </form>
          )}
          {row && (
            <>
              <h3 className="break-words">{row.product}</h3>
              <p>
                {row.quantity} target · {money(row.paise)} budget or value each
              </p>
              {!sample ? (
                <Sourcing
                  row={row}
                  busy={busy}
                  save={(data) =>
                    perform(async () => {
                      const result = await request({
                        ...data,
                        id: row.id,
                        version: row.ledger?.events.length || 0,
                      })
                      setRows((all) =>
                        all.map((item) =>
                          item.id === row.id
                            ? { ...item, status: result.status, ledger: result.ledger }
                            : item,
                        ),
                      )
                    })
                  }
                />
              ) : (
                <>
                  {' '}
                  <div className="bg-white p-5 rounded-2xl my-5 space-y-4">
                    {[
                      [
                        'Blocked match',
                        Math.round((row.paise * 154) / 150),
                        'Over limit after hidden costs',
                      ],
                      ['Local partner', Math.round(row.paise * 0.98), 'Standard match'],
                      ['Closest match', offer(row), 'Best fit · full costs checked'],
                    ].map(([label, price, note]) => (
                      <div className="flex justify-between gap-2" key={label}>
                        <div>
                          <b>{label}</b>
                          <div className="text-sm text-stone-500">{note}</div>
                        </div>
                        <strong>{money(Number(price))}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between font-semibold text-xl">
                    Closest match total <span>{money(offer(row) * row.quantity)}</span>
                  </div>
                  <div className="text-emerald-800 font-medium mt-2">
                    Value difference: {money(saving(row))}
                  </div>
                  <p className="!text-sm my-4">
                    Example matches use fixed rates. Nobody will be contacted and no payment will be made.
                  </p>
                  <div className="mb-5">
                    <Chat key={row.id} index={2} item={row} />
                  </div>
                  {row.status === 'Review' ? (
                    <div className="flex gap-3">
                      <button
                        disabled={busy}
                        className="btn outlineBtn flex-1"
                        onClick={() => decide('Declined')}
                      >
                        Decline
                      </button>
                      <button
                        disabled={busy}
                        className="btn black flex-1"
                        onClick={() => decide('Approved')}
                      >
                        Approve <Check size={18} />
                      </button>
                    </div>
                  ) : (
                    <button className="btn black w-full" onClick={() => modal.current?.close()}>
                      {row.status} · Done
                    </button>
                  )}
                </>
              )}{' '}
            </>
          )}
          {error && (
            <div role="alert" className="text-red-700 mt-3">
              {error}
            </div>
          )}
        </div>
      </dialog>
    </main>
  )
}
