'use client'
import { useRef, useState } from 'react'
import type { Purchase } from '@/payload-types'
import { ArrowRight, Check, ChevronRight, LogOut, Plus, X } from 'lucide-react'
import Chat from './Chat'
import Theme from './Theme'
import { agents } from './agents'
import { offer, money, saving } from './math'
import { seededQuotesFor } from '@/lib/judge-knowledge'
import { Brand } from './Home'
import { request } from './request'
import Mascot from './Mascot'
import { LangToggle, rupees, type Lang } from './agent-ui'
import TinyAsrVoice from './tinyasr-voice'
import { VsNumberHero, VsPillButton, VsStatusPill } from './dashboard-primitives'

type Item = Pick<Purchase, 'id' | 'product' | 'paise' | 'quantity' | 'status'>

const jobsHi = [
  'सप्लायर ढूँढता है',
  'दाम पर बात करता है',
  'टीम चलाता है',
  'खरीदार जोड़ता है',
  'गलत दाम रोकता है',
  'दाम जाँचता है',
]

const copy = {
  en: {
    sample: 'Sample workspace · changes are temporary',
    private: 'Your private workspace',
    simulated: 'Simulated suppliers · no real orders',
    hello: 'Hello,',
    waiting: (n: number) =>
      n === 1 ? 'One deal needs your yes. Nothing moves without it.' : `${n} deals need your yes. Nothing moves without it.`,
    noneWaiting: 'Nothing needs your yes right now. Tell your team what you need next.',
    talk: 'Talk to your team',
    newRequest: 'New request',
    judge: 'Personal setup',
    speakTitle: 'Or just say what you need',
    heard: 'You said',
    useHeard: 'Use this as my request',
    voiceFail: 'Voice is unavailable in this browser. Type the request instead.',
    approvals: 'Needs your yes',
    approvalsSub: 'Check the price. Say yes or no. That is all.',
    review: 'Review',
    allCaught: 'All caught up. No deal is waiting for you.',
    saved: 'Saved so far',
    savedNote: 'on approved deals, against your own ceiling',
    requests: 'Your requests',
    requestsSub: 'Everything your team is working on, in one simple list.',
    units: 'units',
    each: 'each',
    total: 'total',
    youSave: 'you save',
    status: { Review: 'Needs your yes', Approved: 'Approved', Declined: 'Declined' },
    empty: 'No requests yet. Start with one thing you need.',
    start: 'Start a request',
    growth: 'Growth',
    growthNote: 'Savings from approved deals are counted here.',
    reminder: 'Reminder',
    reminderWaiting: (n: number) => `${n} ${n === 1 ? 'deal is' : 'deals are'} waiting for your yes.`,
    reminderNone: 'Nothing is waiting. Your team will remind you here.',
    audit: 'Record',
    auditNote: 'Every price check and decision is recorded. Open your team page to see it.',
    openTeam: 'Open your team page',
    signup: 'Sign up',
    logout: 'Log out',
    close: 'Close',
    simulation: 'Supplier simulation',
    whatNeed: 'What do you need?',
    quantity: 'How many?',
    maxPrice: 'Most you will pay, ₹ per unit',
    compare: 'Compare offers',
    savingLabel: 'Saving…',
    enterItem: 'Enter an item.',
    maxEach: 'max per unit',
    overBudget: 'Over budget after freight',
    standard: 'Standard offer',
    pooled: 'Pooled · freight & GST included',
    pooledTotal: 'Pooled total',
    savingsBudget: 'You save against your ceiling',
    noOrder: 'Example offers use fixed rates. No payment or order will be made.',
    decline: 'No, not now',
    approve: 'Yes, approve',
    done: 'Done',
  },
  hi: {
    sample: 'नमूना वर्कस्पेस · बदलाव अस्थायी हैं',
    private: 'आपका निजी वर्कस्पेस',
    simulated: 'डेमो सप्लायर · कोई असली ऑर्डर नहीं',
    hello: 'नमस्ते,',
    waiting: (n: number) => `${n} सौदे आपकी हाँ का इंतज़ार कर रहे हैं। आपकी हाँ के बिना कुछ नहीं होगा।`,
    noneWaiting: 'अभी कुछ भी आपकी हाँ का इंतज़ार नहीं कर रहा। टीम को बताइए, आगे क्या चाहिए।',
    talk: 'अपनी टीम से बात कीजिए',
    newRequest: 'नई माँग',
    judge: 'पर्सनल सेटअप',
    speakTitle: 'या बस बोलकर बताइए, क्या चाहिए',
    heard: 'आपने कहा',
    useHeard: 'इसे मेरी माँग बनाइए',
    voiceFail: 'इस ब्राउज़र में आवाज़ नहीं चली। माँग लिखकर बताइए।',
    approvals: 'आपकी हाँ चाहिए',
    approvalsSub: 'दाम देखिए। हाँ या ना कहिए। बस इतना ही।',
    review: 'देखिए',
    allCaught: 'सब पूरा है। कोई सौदा आपका इंतज़ार नहीं कर रहा।',
    saved: 'अब तक की बचत',
    savedNote: 'मंज़ूर सौदों पर, आपकी तय सीमा के मुकाबले',
    requests: 'आपकी माँगें',
    requestsSub: 'आपकी टीम जिन कामों पर लगी है, सब एक आसान सूची में।',
    units: 'इकाई',
    each: 'प्रति इकाई',
    total: 'कुल',
    youSave: 'आपकी बचत',
    status: { Review: 'आपकी हाँ चाहिए', Approved: 'मंज़ूर', Declined: 'मना किया' },
    empty: 'अभी कोई माँग नहीं है। एक चीज़ से शुरुआत कीजिए।',
    start: 'माँग शुरू कीजिए',
    growth: 'बढ़त',
    growthNote: 'मंज़ूर सौदों की बचत यहाँ गिनी जाती है।',
    reminder: 'याद दिलाना',
    reminderWaiting: (n: number) => `${n} सौदे आपकी हाँ का इंतज़ार कर रहे हैं।`,
    reminderNone: 'कुछ भी इंतज़ार नहीं कर रहा। टीम यहाँ याद दिलाएगी।',
    audit: 'रिकॉर्ड',
    auditNote: 'हर दाम की जाँच और हर फ़ैसला दर्ज होता है। टीम पेज पर देखिए।',
    openTeam: 'टीम पेज खोलिए',
    signup: 'साइन अप',
    logout: 'लॉग आउट',
    close: 'बंद कीजिए',
    simulation: 'सप्लायर सिम्युलेशन',
    whatNeed: 'आपको क्या चाहिए?',
    quantity: 'कितने चाहिए?',
    maxPrice: 'ज़्यादा से ज़्यादा दाम, ₹ प्रति इकाई',
    compare: 'दाम मिलाइए',
    savingLabel: 'सेव हो रहा है…',
    enterItem: 'एक चीज़ लिखिए।',
    maxEach: 'प्रति इकाई अधिकतम',
    overBudget: 'भाड़े के बाद सीमा से ऊपर',
    standard: 'सामान्य दाम',
    pooled: 'पूल · भाड़ा और GST शामिल',
    pooledTotal: 'पूल कुल',
    savingsBudget: 'आपकी सीमा के मुकाबले बचत',
    noOrder: 'ये उदाहरण दाम तय दरों पर हैं। कोई भुगतान या ऑर्डर नहीं होगा।',
    decline: 'नहीं, अभी नहीं',
    approve: 'हाँ, मंज़ूर है',
    done: 'पूरा',
  },
} as const

export default function Board({
  name,
  initial,
  sample = false,
  judgeMode = false,
  talkHref,
  onDecide,
}: {
  name: string
  initial: Item[]
  sample?: boolean
  judgeMode?: boolean
  talkHref?: string
  onDecide?: (status: 'Approved' | 'Declined') => void
}) {
  const [rows, setRows] = useState(initial)
  const [id, open] = useState('')
  const [product, fill] = useState('')
  const [heard, setHeard] = useState('')
  const [error, warn] = useState('')
  const [busy, setBusy] = useState(false)
  const [agent, choose] = useState(2)
  const [lang, setLang] = useState<Lang>('en')
  const modal = useRef<HTMLDialogElement>(null)
  const t = copy[lang]
  const hi = lang === 'hi'
  const row = rows.find((r) => r.id === id)
  const pending = rows.filter((r) => r.status === 'Review')
  const approved = rows.filter((r) => r.status === 'Approved')
  const savedPaise = approved.reduce((a, b) => a + saving(b), 0)
  const firstName = name.split(' ')[0]

  function show(item: string, keepProduct = false) {
    warn('')
    if (!keepProduct) fill('')
    open(item)
    modal.current?.showModal()
  }

  async function perform(fn: () => Promise<void>) {
    setBusy(true)
    warn('')
    try {
      await fn()
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function decide(status: 'Approved' | 'Declined') {
    if (!row) return
    perform(async () => {
      if (!sample) await request({ action: 'decide', id, status })
      setRows(rows.map((r) => (r.id === id ? { ...r, status } : r)))
      onDecide?.(status)
    })
  }

  function decideRow(item: Item, status: 'Approved' | 'Declined') {
    perform(async () => {
      if (!sample) await request({ action: 'decide', id: item.id, status })
      setRows(rows.map((r) => (r.id === item.id ? { ...r, status } : r)))
      onDecide?.(status)
    })
  }

  function browserVoice(tag: string) {
    const w = window as Window & { SpeechRecognition?: any; webkitSpeechRecognition?: any }
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition) return warn(t.voiceFail)
    const input = new Recognition()
    input.lang = tag
    input.onresult = (e: { results: { transcript: string }[][] }) =>
      setHeard(e.results[0][0].transcript.slice(0, 90))
    input.onerror = () => warn(t.voiceFail)
    try {
      input.start()
    } catch {
      warn(t.voiceFail)
    }
  }

  const statusPill = (status: Item['status']) => (
    <VsStatusPill status={status === 'Review' ? 'waiting' : status === 'Approved' ? 'approved' : 'done'}>
      {t.status[status as keyof typeof t.status] || status}
    </VsStatusPill>
  )

  return (
    <main id="main"
      lang={hi ? 'hi' : 'en'}
      className={`min-h-dvh pb-16 text-left tracking-tight ${
        hi
          ? "[font-family:'Noto_Sans_Devanagari_Variable','DM_Sans_Variable',sans-serif] [&_em]:[font-family:'Noto_Sans_Devanagari_Variable',sans-serif] [&_em]:not-italic [&_h1]:tracking-normal [&_h2]:tracking-normal [&_h3]:tracking-normal"
          : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-[5%] py-5">
        <Brand />
        <div className="flex flex-wrap items-center gap-3">
          <LangToggle lang={lang} setLang={setLang} />
          <Theme />
          {judgeMode ? (
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#ffd6bc] uppercase">{name[0]}</span>
          ) : sample ? (
            <a href="/signup" className="btn black !h-11 !px-5 !text-sm">
              {t.signup} <ArrowRight size={16} />
            </a>
          ) : (
            <button
              disabled={busy}
              className="flex items-center gap-3 text-sm font-medium"
              onClick={() =>
                perform(async () => {
                  await request({ action: 'logout' })
                  location.replace('/')
                })
              }
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#ffd6bc] uppercase">
                {name[0]}
              </span>
              {t.logout} <LogOut size={17} />
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto w-[91%] max-w-[1240px] text-left">
        <div className="flex flex-wrap justify-between gap-2 py-5 text-sm text-stone-600">
          <span>{judgeMode ? (hi ? 'पर्सनल वर्कस्पेस · लॉगिन नहीं, कुछ सेव नहीं होता' : 'Personal workspace · no sign-in, nothing is saved') : sample ? t.sample : t.private}</span>
          <span>{t.simulated}</span>
        </div>
        {error && !id && (
          <div role="alert" className="mb-4 text-red-700">
            {error}
          </div>
        )}

        {/* Hero: one clear action, the whole team on the right */}
        <section className="grid items-center gap-10 pb-12 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-[6%]">
          <div className="animate-[rise_0.75s_both] text-left">
            {hi ? (
              <h1 className="max-w-[14ch] !text-[clamp(44px,5.4vw,80px)] font-bold !leading-[1.3] !tracking-normal">
                {t.hello} <span className="font-semibold text-[#fa4e23]">{firstName}.</span>
              </h1>
            ) : (
              <h1 className="!text-[clamp(56px,6.4vw,104px)]">
                {t.hello} <em>{firstName}.</em>
              </h1>
            )}
            <p className={`mt-6 max-w-[26em] !text-[clamp(18px,1.5vw,23px)] ${hi ? '!leading-[1.75]' : '!leading-[1.45]'}`}>
              {pending.length ? t.waiting(pending.length) : t.noneWaiting}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href={talkHref || (sample ? '/judge-demo' : '/agent-flow')} className="btn black !h-14 !px-8 !text-lg">
                {t.talk} <ArrowRight size={19} />
              </a>
              <button className="btn outlineBtn !h-14 !text-lg" onClick={() => show('new')}>
                <Plus size={19} /> {t.newRequest}
              </button>
              {!sample && (
                <a href="/judge-demo" className="font-semibold text-[#cd3912] hover:text-[#fa4e23]">
                  {t.judge}
                </a>
              )}
            </div>
            <details className="mt-10 border-t border-[#191815]/15 pt-2">
              <summary className="!justify-start gap-3 !py-4 !text-[17px] font-semibold hover:text-[#fa4e23]">
                {t.speakTitle} <span aria-hidden>›</span>
              </summary>
              <div className="pb-2 pt-1">
                <TinyAsrVoice lang={lang} onTranscript={(text) => setHeard(text.slice(0, 90))} onFallback={browserVoice} />
              </div>
              {heard && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-[17px]">
                    {t.heard}: <strong>“{heard}”</strong>
                  </span>
                  <button
                    className="btn orange !h-11 !text-[15px]"
                    onClick={() => {
                      fill(heard)
                      show('new', true)
                    }}
                  >
                    {t.useHeard}
                  </button>
                </div>
              )}
            </details>
          </div>

          <div className="animate-[rise_0.8s_both]">
            <div className="grid grid-cols-3 gap-x-3 gap-y-8 sm:gap-x-5">
              {agents.map(([label, job], i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={agent === i}
                  onClick={() => choose(i)}
                  className="group text-left"
                >
                  <div
                    className="w-full max-w-[150px] transition duration-300 group-hover:-translate-y-2"
                    style={{ rotate: `${[-4, 4, -3, 4, -3, 5][i]}deg` }}
                  >
                    <Mascot index={i} />
                  </div>
                  <div className={`mt-1 text-[clamp(16px,1.5vw,22px)] font-semibold tracking-[-0.04em] ${agent === i ? 'text-[#fa4e23]' : ''}`}>
                    {label}
                  </div>
                  <div className={`text-[15px] text-[#56544f] ${hi ? 'leading-[1.6]' : ''}`}>
                    {hi ? jobsHi[i] : job}
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-8">
              <Chat index={agent} key={agent} />
            </div>
          </div>
        </section>

        {/* Approvals first */}
        <section className="border-t border-[#191815]/20 py-12 text-left">
          <small>01 · VyapaarSetu</small>
          <h2 className="!mb-3 mt-5 !text-[clamp(40px,4.6vw,72px)]">{t.approvals}</h2>
          <p className={hi ? '!leading-[1.75]' : ''}>{t.approvalsSub}</p>
          {pending.length ? (
            <div className="mt-8">
              {pending.map((r) => (
                <div
                  key={r.id}
                  className="grid gap-4 border-t border-[#191815]/15 py-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="break-words text-[clamp(24px,2.6vw,38px)] font-semibold leading-tight tracking-[-0.045em]">
                      {r.product}
                    </div>
                    <div className="mt-2 text-[16px] text-[#56544f]">
                      {offer(r) === null
                        ? `${r.quantity.toLocaleString('en-IN')} ${t.units} · max ${rupees(r.paise)} ${t.each} · no seeded or live quote yet`
                        : <>{r.quantity.toLocaleString('en-IN')} {t.units} · {rupees(offer(r) as number)} {t.each} · {t.total}{' '}
                          <strong className="text-[#191815]">{money((offer(r) as number) * r.quantity)}</strong> · {t.youSave}{' '}
                          <strong className="text-[#fa4e23]">{money(saving(r))}</strong></>}
                    </div>
                  </div>
                  <span className="flex flex-wrap gap-2 justify-self-start sm:justify-self-end">
                    <VsPillButton tone="outline" onClick={() => show(r.id)}>
                      {t.review}
                    </VsPillButton>
                    <VsPillButton tone="accent" disabled={busy || offer(r) === null} onClick={() => decideRow(r, 'Approved')}>
                      {hi ? 'हाँ' : 'Yes'} ✓
                    </VsPillButton>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-8 text-[20px] font-medium">{t.allCaught}</p>
          )}
        </section>

        {/* Savings as an editorial number, not a stat card */}
        <section className="grid gap-8 border-t border-[#191815]/20 py-12 text-left lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-[8%]">
          <div>
            <small>02 · VyapaarSetu</small>
            <div className="mt-5">
              <VsNumberHero label={t.saved} value={money(savedPaise)} note={t.savedNote} />
            </div>
          </div>
          <div>
            <h3 className="!text-[clamp(30px,3vw,44px)]">{t.requests}</h3>
            <p className={`!text-[16px] ${hi ? '!leading-[1.75]' : ''}`}>{t.requestsSub}</p>
            {rows.length ? (
              <div className="mt-5">
                {rows.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => show(r.id)}
                    className="group flex w-full items-center gap-4 border-t border-[#191815]/15 py-5 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[19px] font-semibold tracking-[-0.03em] group-hover:text-[#fa4e23]">
                        {r.product}
                      </span>
                      <span className="block text-[15px] text-[#56544f]">
                        {r.quantity.toLocaleString('en-IN')} {t.units} · {offer(r) === null ? `max ${rupees(r.paise)} ${t.each} · no quote yet` : `${rupees(offer(r) as number)} ${t.each}`}
                      </span>
                    </span>
                    <strong className="hidden shrink-0 text-[18px] sm:block">{offer(r) === null ? '—' : money((offer(r) as number) * r.quantity)}</strong>
                    {statusPill(r.status)}
                    <ChevronRight size={17} className="shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-6 text-left">
                <div className="w-28">
                  <Mascot index={3} />
                </div>
                <p className="mt-3 text-[19px] font-medium">{t.empty}</p>
                <button className="btn black mt-4" onClick={() => show('new')}>
                  {t.start}
                </button>
              </div>
            )}
          </div>
        </section>

        <p className="!text-[15px] border-t border-[#191815]/20 py-8">
          {pending.length ? t.reminderWaiting(pending.length) : t.reminderNone} {t.auditNote}{' '}
          <a href={talkHref || (sample ? '/judge-demo' : '/agent-flow')} className="font-semibold text-[#cd3912] hover:text-[#fa4e23]">
            {t.openTeam} →
          </a>
        </p>
      </div>

      <dialog aria-modal="true"
        ref={modal}
        onCancel={(e) => {
          if (busy) e.preventDefault()
        }}
        onClose={() => open('')}
        aria-label={t.requests}
      >
        <div className="p-6 text-left sm:p-9">
          <div className="mb-6 flex items-center justify-between">
            <small>{t.simulation}</small>
            <button disabled={busy} onClick={() => modal.current?.close()} aria-label={t.close}>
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
                if (!item.product) return warn(t.enterItem)
                if (!Number.isInteger(item.quantity) || item.quantity < 1) return warn(t.enterItem)
                perform(async () => {
                  const next = sample ? crypto.randomUUID() : (await request({ action: 'buy', ...item })).id
                  setRows([{ ...item, id: next, status: 'Review' }, ...rows])
                  open(next)
                })
              }}
            >
              <h3>{t.newRequest}</h3>
              <label className="field">
                {t.whatNeed}
                <input
                  value={product}
                  onChange={(e) => fill(e.target.value)}
                  maxLength={90}
                  required
                  placeholder="e.g. Cotton fabric"
                />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="field">
                  {t.quantity}
                  <input name="quantity" min={1} max={1000000} step={1} type="number" required placeholder="500" />
                </label>
                <label className="field">
                  {t.maxPrice}
                  <input name="price" type="number" step="0.01" min="1" max="1000000" required placeholder="120.00" />
                </label>
              </div>
              <button className="btn orange w-full" disabled={busy}>
                {busy ? t.savingLabel : t.compare} <ArrowRight size={18} />
              </button>
            </form>
          )}
          {row && (
            <>
              <h3 className="break-words">{row.product}</h3>
              <p>
                {row.quantity.toLocaleString('en-IN')} {t.units} · {money(row.paise)} {t.maxEach}
              </p>
              <div className="my-5 space-y-4 rounded-2xl bg-white p-5">
                {seededQuotesFor(row.product, row.paise).length ? seededQuotesFor(row.product, row.paise).map((q) => (
                  <div className="flex justify-between gap-2" key={q.supplier}>
                    <div>
                      <b>{q.supplier}</b>
                      <div className="text-sm text-stone-500">{q.blocked ? t.overBudget : q.pooledOnly ? t.pooled : t.standard} · {q.region}</div>
                    </div>
                    <strong>{money(q.landedPaise)}</strong>
                  </div>
                )) : <p className="font-medium">No seeded or live quote exists for this yet. VyapaarSetu will not invent partners or prices.</p>}
              </div>
              {offer(row) !== null && (<>
              <div className="flex justify-between text-xl font-semibold">
                {t.pooledTotal} <span>{money((offer(row) as number) * row.quantity)}</span>
              </div>
              <div className="mt-2 font-medium text-emerald-800">
                {t.savingsBudget}: {money(saving(row))}
              </div>
              </>)}
              <p className="!text-sm my-4">{t.noOrder}</p>
              <div className="mb-5">
                <Chat key={row.id} index={2} item={row} />
              </div>
              {row.status === 'Review' ? (
                <div className="flex gap-3">
                  <button disabled={busy} className="btn outlineBtn flex-1" onClick={() => decide('Declined')}>
                    {t.decline}
                  </button>
                  <button disabled={busy || offer(row) === null} className="btn black flex-1 disabled:opacity-35" onClick={() => decide('Approved')}>
                    {t.approve} <Check size={18} />
                  </button>
                </div>
              ) : (
                <button className="btn black w-full" onClick={() => modal.current?.close()}>
                  {t.status[row.status as keyof typeof t.status] || row.status} · {t.done}
                </button>
              )}
            </>
          )}
          {error && (
            <div role="alert" className="mt-3 text-red-700">
              {error}
            </div>
          )}
        </div>
      </dialog>
    </main>
  )
}
