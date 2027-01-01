'use client'
import { useEffect } from 'react'
import { Check, ShieldCheck, Volume2, X } from 'lucide-react'
import { Brand } from './Home'
import Mascot from './Mascot'
import Theme from './Theme'

export type Lang = 'en' | 'hi'
export const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
export const whole = (paise: number) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`

// Exact agents from Dhyey's repo, screenshot order everywhere:
// Echo (sourcing) 0, Pico (negotiator) 1, Kito (lead) 2,
// Moss (pooling) 3, Aster (guard) 4, Tally (benchmark) 5.
export const TEAM = [
  { name: 'Echo', role: 'Sourcing', mascot: 0, en: 'Finds people and opportunities', hi: 'लोग और मौके ढूँढता है' },
  { name: 'Pico', role: 'Negotiator', mascot: 1, en: 'Drafts and follows up', hi: 'संदेश लिखता है' },
  { name: 'Kito', role: 'Lead', mascot: 2, en: 'Runs the team', hi: 'टीम चलाता है' },
  { name: 'Moss', role: 'Pooling', mascot: 3, en: 'Connects supply and demand', hi: 'माँग और आपूर्ति जोड़ता है' },
  { name: 'Aster', role: 'Guard', mascot: 4, en: 'Blocks hidden costs', hi: 'छिपे खर्च रोकता है' },
  { name: 'Tally', role: 'Benchmark', mascot: 5, en: 'Checks the maths', hi: 'हिसाब जाँचता है' },
]

export const COPY = {
  en: {
    simulated: 'Simulated suppliers · demo',
    heroA: 'Tell your story once.',
    heroB: 'Your team does the rest.',
    heroSub: 'One personal agent for your whole business. Nothing is ordered without your yes.',
    judgeHeroSub: 'Your workspace, exactly as signed in. First you tell your story — then your team works.',
    step1: 'Your story',
    storyQ: 'What do you sell? What do you need?',
    speak: 'Speak',
    listening: 'Listening… tap to stop',
    understand: 'Understand my story',
    thinking: 'Understanding…',
    understood: 'Here is what I understood',
    confirm: 'Yes, that’s right',
    edit: 'Not quite',
    saved: 'Saved to your business memory.',
    step2: 'Your team at work',
    run: 'Put my team to work',
    running: 'Your team is working…',
    runHint: 'Confirm your story first, then your team checks every price.',
    blocked: 'Blocked by Aster',
    claimed: 'claimed',
    pooled: 'Pooled for scale',
    solo: 'Solo price',
    youSave: 'You save',
    total: 'Total',
    perUnit: 'per unit',
    decision: 'Your decision',
    listen: 'Listen',
    approve: 'Yes, place the order',
    decline: 'No, not now',
    poDone: 'Order placed (simulated)',
    poNote: 'No real order or payment was made.',
    rejected: 'Declined. No order was created.',
    draft: 'Message for the supplier',
    draftNote: 'Draft only — never sent without you.',
    makeDraft: 'Write the supplier message',
    copy: 'Copy',
    copied: 'Copied',
    how: 'How the team decided',
    audit: 'Audit trail',
    auditNote: 'Every rupee is calculated by code, never guessed.',
    reminder: 'Reminder',
    growth: 'Saved so far',
    waking: 'Waking your team…',
    judgeNote: 'Only your yes moves an order.',
    signIn: 'Sign in',
    dashboard: 'Dashboard',
    judgeDemo: 'Personal setup',
    summary: (best: string, v?: { savingPaise?: number; totalPaise?: number; unitPaise?: number; ceilingPaise?: number; trapBlocked?: boolean; trapPaise?: number; trapName?: string }) => {
      const saving = whole(v?.savingPaise ?? 0)
      const total = whole(v?.totalPaise ?? 0)
      const unit = rupees(v?.unitPaise ?? 0)
      const ceiling = rupees(v?.ceilingPaise ?? 0)
      const trap = rupees(v?.trapPaise ?? 0)
      const lead = v?.trapBlocked === false
        ? `${v?.trapName ?? 'The highest offer'} at ${trap} is within your ${ceiling} limit, so Aster did not block it.`
        : `Aster stopped ${v?.trapName ?? 'the highest offer'} at ${trap} — above your ${ceiling} limit.`
      return `${lead} With the pool, ${best} gives ${unit} per unit. Total ${total}, and you save ${saving}. Shall I place the order?`
    },
  },
  hi: {
    simulated: 'डेमो सप्लायर · सिम्युलेटेड',
    heroA: 'अपनी कहानी एक बार बताइए।',
    heroB: 'बाकी काम आपकी टीम करेगी।',
    heroSub: 'आपके पूरे व्यापार के लिए एक पर्सनल एजेंट। आपकी हाँ के बिना कोई ऑर्डर नहीं।',
    judgeHeroSub: 'आपका वर्कस्पेस, बिल्कुल साइन-इन जैसा। पहले आपकी कहानी — फिर आपकी टीम काम पर।',
    step1: 'आपकी कहानी',
    storyQ: 'आप क्या बेचती हैं? आपको क्या चाहिए?',
    speak: 'बोलिए',
    listening: 'सुन रहे हैं… रोकने के लिए दबाएँ',
    understand: 'मेरी कहानी समझो',
    thinking: 'समझ रहे हैं…',
    understood: 'मैंने यह समझा',
    confirm: 'हाँ, सही है',
    edit: 'ऐसा नहीं है',
    saved: 'आपकी व्यापारिक याद में सेव हो गया।',
    step2: 'आपकी टीम काम पर',
    run: 'टीम को काम दो',
    running: 'आपकी टीम काम कर रही है…',
    runHint: 'पहले कहानी पक्की कीजिए, फिर टीम हर दाम जाँचेगी।',
    blocked: 'गार्ड ने रोका',
    claimed: 'बताया था',
    pooled: 'पूल के साथ बेहतर दाम',
    solo: 'अकेले का दाम',
    youSave: 'आपकी बचत',
    total: 'कुल',
    perUnit: 'प्रति इकाई',
    decision: 'आपका फ़ैसला',
    listen: 'सुनो',
    approve: 'हाँ, ऑर्डर भेजो',
    decline: 'नहीं, अभी नहीं',
    poDone: 'ऑर्डर हो गया (सिम्युलेटेड)',
    poNote: 'कोई असली ऑर्डर या भुगतान नहीं हुआ।',
    rejected: 'मना कर दिया। कोई ऑर्डर नहीं बना।',
    draft: 'सप्लायर के लिए संदेश',
    draftNote: 'सिर्फ़ ड्राफ़्ट — आपके बिना कभी नहीं भेजा जाता।',
    makeDraft: 'सप्लायर का संदेश लिखो',
    copy: 'कॉपी करो',
    copied: 'कॉपी हो गया',
    how: 'टीम ने कैसे तय किया',
    audit: 'हिसाब का रिकॉर्ड',
    auditNote: 'हर रुपया कोड से गिना जाता है, अंदाज़े से नहीं।',
    reminder: 'याद दिलाना',
    growth: 'अब तक की बचत',
    waking: 'आपकी टीम जाग रही है…',
    judgeNote: 'सिर्फ़ आपकी हाँ से ऑर्डर चलता है।',
    signIn: 'साइन इन',
    dashboard: 'डैशबोर्ड',
    judgeDemo: 'पर्सनल सेटअप',
    summary: (best: string, v?: { savingPaise?: number; totalPaise?: number; unitPaise?: number }) => `${best} सबसे अच्छा विकल्प है। कुल ${whole(v?.totalPaise ?? 0)}, प्रति इकाई ${rupees(v?.unitPaise ?? 0)}, बचत ${whole(v?.savingPaise ?? 0)}। यह simulated उदाहरण है; आपकी मंज़ूरी के बिना कुछ नहीं भेजा जाएगा।`,
  },
} as const

export function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="flex rounded-full border border-[#191815]/25 p-1 text-[15px] font-semibold" role="group" aria-label="Language">
      {(['en', 'hi'] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={`rounded-full px-4 py-1.5 transition ${lang === l ? 'bg-[#191815] text-[#f9f6f1]' : 'text-[#56544f] hover:text-[#fa4e23]'}`}
        >
          {l === 'en' ? 'English' : 'हिन्दी'}
        </button>
      ))}
    </div>
  )
}

export function Shell({
  lang, setLang, right, children, bare,
}: {
  lang: Lang; setLang: (l: Lang) => void; right?: React.ReactNode; children: React.ReactNode; bare?: boolean
}) {
  useEffect(() => { document.documentElement.lang = lang === 'hi' ? 'hi' : 'en' }, [lang])
  const cls = lang === 'hi' ? "[font-family:'Noto_Sans_Devanagari_Variable','DM_Sans_Variable',sans-serif] [&_em]:[font-family:'Noto_Sans_Devanagari_Variable',sans-serif] [&_em]:not-italic [&_h1]:tracking-normal [&_h2]:tracking-normal" : ''
  // bare: the child brings its own header (exact Board dashboard) — no outer
  // VyapaarSetu header/footer or width wrapper, so headers never duplicate.
  if (bare) return <main id="main" lang={lang === 'hi' ? 'hi' : 'en'} className={cls}>{children}</main>
  return (
    <main id="main" lang={lang === 'hi' ? 'hi' : 'en'} className={cls}>
      <header>
        <Brand />
        <div className="flex items-center gap-5">
          {right}
          <Theme />
          <LangToggle lang={lang} setLang={setLang} />
        </div>
      </header>
      <div className="mx-auto w-[88%] max-w-[1240px]">{children}</div>
      <footer className="mt-10">
        <Brand />
        <a href="#top" onClick={(e) => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }}>Back to top ↑</a>
      </footer>
    </main>
  )
}

export function Loading({ lang }: { lang: Lang }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-[6%] text-center">
      <div className="flex items-end justify-center">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`w-[15vw] max-w-28 ${i ? '-ml-4' : ''}`} style={{ rotate: `${[-5, 5, -3, 5, -4, 6][i]}deg` }}>
            <Mascot index={i} />
          </div>
        ))}
      </div>
      <small className="mt-6">{COPY[lang].waking}</small>
      <div className="mt-5 h-1 w-40 overflow-hidden rounded-full bg-[#191815]/10">
        <div className="h-full w-1/3 animate-[loadslide_1.2s_ease-in-out_infinite] rounded-full bg-[#fa4e23]" />
      </div>
      <style>{`@keyframes loadslide{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}`}</style>
    </main>
  )
}

export function Hero({ lang, judge }: { lang: Lang; judge?: boolean }) {
  const t = COPY[lang]
  const hi = lang === 'hi'
  return (
    <section className="pb-[clamp(56px,7vw,104px)] pt-[clamp(36px,5.6vh,82px)] text-left">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-[6%]">
        <div className="animate-[rise_0.75s_both]">
          <small>{t.simulated}</small>
          {hi ? (
            <h1 className="mt-6 max-w-[16ch] !text-[clamp(38px,4.6vw,68px)] font-bold !leading-[1.3] !tracking-normal">
              <span className="block">{t.heroA}</span>
              <span className="block font-semibold text-[#fa4e23]">{t.heroB}</span>
            </h1>
          ) : (
            <h1 className="mt-6 !text-[clamp(58px,7.2vw,112px)]">
              Tell your
              <br />
              story once.
              <br />
              <em>
                Your team
                <br />
                does the rest.
              </em>
            </h1>
          )}
          <p className={`mt-8 max-w-[28em] !text-[clamp(18px,1.45vw,23px)] ${hi ? '!leading-[1.75]' : '!leading-[1.42]'}`}>
            {judge ? t.judgeHeroSub : t.heroSub}
          </p>
        </div>
        <div className="animate-[rise_0.8s_both]">
          <div className="grid grid-cols-3 gap-x-2 gap-y-8 sm:gap-x-4">
            {TEAM.map((a, i) => (
              <div key={a.name} className="group text-center">
                <div
                  className="mx-auto w-full max-w-[148px] transition duration-300 group-hover:-translate-y-2"
                  style={{ rotate: `${[-4, 4, -3, 4, -3, 5][i]}deg` }}
                >
                  <Mascot index={a.mascot} />
                </div>
                <div className="mt-1 text-[clamp(16px,1.5vw,22px)] font-semibold tracking-[-0.04em]">{a.name}</div>
                <div className={`text-[15px] text-[#56544f] ${hi ? 'leading-[1.6]' : ''}`}>{hi ? a.hi : a.en}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export type AgentStatus = 'waiting' | 'ready' | 'working' | 'done'

export function AgentRoster({ lang, statuses }: { lang: Lang; statuses: AgentStatus[] }) {
  const hi = lang === 'hi'
  const label: Record<AgentStatus, string> = hi
    ? { waiting: 'इंतज़ार में', ready: 'तैयार', working: 'काम कर रहा है…', done: 'हो गया' }
    : { waiting: 'Waiting', ready: 'Ready', working: 'Working…', done: 'Done' }
  const dot: Record<AgentStatus, string> = {
    waiting: 'bg-[#8a877f]', ready: 'bg-[#f2c14e]', working: 'animate-pulse bg-[#fa4e23]', done: 'bg-[#7fc97f]',
  }
  return (
    <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-5" aria-label={hi ? 'आपकी छह एजेंटों की टीम' : 'Your six-agent team'}>
      {TEAM.map((a, i) => {
        const status = statuses[i] || 'waiting'
        return (
          <div key={a.name} className="border-t border-[#ffffff35] pt-4 text-left">
            <div
              className={`w-full max-w-[118px] transition duration-300 ${status === 'waiting' ? 'opacity-55 saturate-50' : ''} ${status === 'working' ? '-translate-y-1.5' : ''}`}
              style={{ rotate: `${[-4, 4, -3, 4, -3, 5][i]}deg` }}
            >
              <Mascot index={a.mascot} />
            </div>
            <div className="mt-2 text-[19px] font-semibold tracking-[-0.035em] text-white">{a.name}</div>
            <div className={`text-[14px] text-[#c9c6bf] ${hi ? 'leading-[1.6]' : 'leading-snug'}`}>{hi ? a.hi : a.en}</div>
            <div className="mt-2 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#c9c6bf]">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot[status]}`} />
              <span className={hi ? 'normal-case tracking-normal' : ''}>{label[status]}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function StepCard({
  n, title, dark, lang = 'en', agentStatuses, children,
}: {
  n: number; title: string; dark?: boolean; lang?: Lang; agentStatuses?: AgentStatus[]; children: React.ReactNode
}) {
  if (dark) {
    return (
      <section className="dark -mx-[3%] rounded-[36px] px-[6%] py-[clamp(48px,6vw,88px)] text-left sm:-mx-[2%]">
        <small>{`0${n} · VyapaarSetu`}</small>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 className="!mb-0 !text-[clamp(44px,4.8vw,76px)]">{title}</h2>
          <p className="!mb-2 max-w-[24em] !text-[16px] !text-[#c9c6bf]">
            {lang === 'hi'
              ? 'छह विशेषज्ञ, हर एक का अपना काम। आपकी जानकारी पक्की होते ही सब काम पर लगते हैं।'
              : 'Six specialists, each with one job. They start only from knowledge you confirm.'}
          </p>
        </div>
        <AgentRoster lang={lang} statuses={agentStatuses || TEAM.map(() => 'waiting' as AgentStatus)} />
        <div className="mt-12 min-w-0 border-t border-[#ffffff35] pt-10">{children}</div>
      </section>
    )
  }
  return (
    <section className="border-t border-[#191815]/20 py-[clamp(56px,7vw,104px)] text-left">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-[8%]">
        <div className="lg:sticky lg:top-10 lg:self-start">
          <small>{`0${n} · VyapaarSetu`}</small>
          <h2 className="!mb-0 mt-6 !text-[clamp(44px,4.8vw,76px)]">{title}</h2>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  )
}

export type Quote = { supplier: string; landedPaise: number; claimedLandedPaise: number | null; blocked: boolean; pooledOnly: boolean }
export type Trace = { agent: string; job: string; detail: string }

export function Quotes({ lang, quotes, pool }: { lang: Lang; quotes: Quote[]; pool?: { founderCount: number; totalUnits: number } }) {
  const t = COPY[lang]
  const ordered = [...quotes].sort((a, b) => Number(a.blocked) - Number(b.blocked) || a.landedPaise - b.landedPaise)
  return (
    <div className="grid gap-10 sm:grid-cols-3 sm:gap-6">
      {ordered.map((q) => (
        <div key={q.supplier} className="border-t border-[#ffffff35] pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[17px] font-semibold tracking-[-0.03em]">{q.supplier}</span>
            {q.blocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fa4e23] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                <ShieldCheck size={12} /> {t.blocked}
              </span>
            )}
          </div>
          <div className={`mt-3 text-[clamp(38px,3.6vw,54px)] font-[620] leading-none tracking-[-0.06em] ${q.blocked ? 'text-[#c9c6bf]' : q.pooledOnly ? 'text-[#fa4e23]' : ''}`}>
            {rupees(q.landedPaise)}
          </div>
          <p className="mt-3 !text-[15px] !text-[#c9c6bf]">
            {q.blocked
              ? `${t.claimed} ${rupees(q.claimedLandedPaise || 0)}`
              : q.pooledOnly
                ? pool
                  ? lang === 'hi'
                    ? `पूल · ${pool.founderCount} संस्थापक, ${pool.totalUnits.toLocaleString('en-IN')} जार`
                    : `Pooled · ${pool.founderCount} founders, ${pool.totalUnits.toLocaleString('en-IN')} units`
                  : t.pooled
                : t.solo}
          </p>
        </div>
      ))}
    </div>
  )
}

export function TraceList({ lang, trace }: { lang: Lang; trace: Trace[] }) {
  const t = COPY[lang]
  return (
    <details className="group mt-10">
      <summary className="!justify-start gap-3 !py-4 !text-[17px] text-[#c9c6bf] hover:text-white">
        {t.how}
        <span className="transition group-open:rotate-90">›</span>
      </summary>
      <ol>
        {trace.map((s) => (
          <li key={s.agent} className="flex items-center gap-5 border-t border-[#ffffff35] py-4">
            <span className="w-14 shrink-0"><Mascot index={TEAM.find((a) => a.name === s.agent || a.role === s.agent)?.mascot ?? 2} /></span>
            <span>
              <span className="text-[19px] font-semibold tracking-[-0.035em]">{s.agent}</span>
              <span className="block text-[15px] leading-snug text-[#c9c6bf]">{s.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </details>
  )
}

export function Decision({
  lang, summary, onListen, children, savingPaise = 0, totalPaise = 0, unitPaise = 0,
}: {
  lang: Lang; summary: string; onListen: () => void; children?: React.ReactNode
  savingPaise?: number; totalPaise?: number; unitPaise?: number
}) {
  const t = COPY[lang]
  return (
    <div className="quote mt-12 !max-w-none rotate-[1deg] !p-[clamp(26px,3.4vw,48px)]">
      <small>{t.decision}</small>
      <div className="mt-5 flex flex-wrap items-end gap-x-10 gap-y-3">
        <span>
          <span className="block text-[15px] text-[#56544f]">{t.youSave}</span>
          <span className="text-[clamp(52px,5vw,76px)] font-[620] leading-none tracking-[-0.065em]">{whole(savingPaise)}</span>
        </span>
        <span className="pb-2 text-[17px] text-[#56544f]">
          {t.total} <strong className="text-[#191815]">{whole(totalPaise)}</strong> · {rupees(unitPaise)} {t.perUnit}
        </span>
      </div>
      <p className={`mt-5 !text-[17px] !text-[#56544f] ${lang === 'hi' ? '!leading-[1.75]' : ''}`}>{summary}</p>
      <button type="button" onClick={onListen} className="btn black mt-6">
        <Volume2 size={18} /> {t.listen}
      </button>
      {children}
    </div>
  )
}

export { Check, X }
