'use client'
import { Check, ShieldCheck, Volume2, X } from 'lucide-react'
import { Brand } from './Home'
import Mascot from './Mascot'

export type Lang = 'en' | 'hi'
export const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
export const whole = (paise: number) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`

export const TEAM = [
  { name: 'Lead', en: 'Runs the team', hi: 'टीम चलाता है' },
  { name: 'Sourcing', en: 'Finds suppliers', hi: 'सप्लायर ढूँढता है' },
  { name: 'Negotiator', en: 'Drafts counters', hi: 'जवाब लिखता है' },
  { name: 'Pooling', en: 'Joins buyers', hi: 'खरीदार जोड़ता है' },
  { name: 'Guard', en: 'Blocks bad prices', hi: 'गलत दाम रोकता है' },
  { name: 'Benchmark', en: 'Checks the price', hi: 'दाम जाँचता है' },
]

export const COPY = {
  en: {
    simulated: 'Simulated suppliers · demo',
    heroA: 'Tell your story once.',
    heroB: 'Your team does the rest.',
    heroSub: 'One personal agent for your whole business. Nothing is ordered without your yes.',
    judgeHeroSub: 'A read-only tour of Sunita’s order. Nothing here is saved or sent.',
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
    blocked: 'Blocked by Guard',
    claimed: 'claimed',
    pooled: 'Pooled · 5 founders, 5,000 jars',
    solo: 'Solo price',
    youSave: 'You save',
    total: 'Total',
    perJar: 'per jar',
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
    judgeNote: 'Read-only tour — in Sunita’s workspace, only her yes moves an order.',
    signIn: 'Sign in',
    dashboard: 'Dashboard',
    judgeDemo: 'Judge demo',
    summary: (best: string) =>
      `Guard stopped Shree Packaging at ₹15.40 — above your ₹15.00 limit. With the pool, ${best} gives ₹13.90 per jar. Total ₹13,900, and you save ₹1,100. Shall I place the order?`,
  },
  hi: {
    simulated: 'डेमो सप्लायर · सिम्युलेटेड',
    heroA: 'अपनी कहानी एक बार बताइए।',
    heroB: 'बाकी काम आपकी टीम करेगी।',
    heroSub: 'आपके पूरे व्यापार के लिए एक पर्सनल एजेंट। आपकी हाँ के बिना कोई ऑर्डर नहीं।',
    judgeHeroSub: 'सुनीता के ऑर्डर की झलक। यहाँ कुछ भी सेव या भेजा नहीं जाता।',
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
    pooled: 'पूल · 5 संस्थापक, 5,000 जार',
    solo: 'अकेले का दाम',
    youSave: 'आपकी बचत',
    total: 'कुल',
    perJar: 'प्रति जार',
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
    judgeNote: 'सिर्फ़ देखने के लिए — सुनीता के वर्कस्पेस में सिर्फ़ उनकी हाँ से ऑर्डर चलता है।',
    signIn: 'साइन इन',
    dashboard: 'डैशबोर्ड',
    judgeDemo: 'जज डेमो',
    summary: (_best: string) => '',
  },
} as const

export function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="flex rounded-full border border-black/15 bg-white p-1 text-sm font-medium" role="group" aria-label="Language">
      {(['en', 'hi'] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={`rounded-full px-4 py-1.5 transition ${lang === l ? 'bg-[#191815] text-white' : 'text-stone-500 hover:text-black'}`}
        >
          {l === 'en' ? 'English' : 'हिन्दी'}
        </button>
      ))}
    </div>
  )
}

export function Shell({
  lang, setLang, right, children,
}: {
  lang: Lang; setLang: (l: Lang) => void; right: React.ReactNode; children: React.ReactNode
}) {
  return (
    <main lang={lang === 'hi' ? 'hi' : 'en'} className={`min-h-dvh pb-20 ${lang === 'hi' ? "[font-family:'Noto_Sans_Devanagari_Variable','DM_Sans_Variable',sans-serif] tracking-normal [&_h1]:tracking-normal [&_h2]:tracking-normal [&_p]:tracking-normal" : 'tracking-tight'}`}>
      <header className="!h-auto flex flex-wrap items-center justify-between gap-3 px-[5%] py-5">
        <Brand />
        <span className="flex items-center gap-4">
          {right}
          <LangToggle lang={lang} setLang={setLang} />
        </span>
      </header>
      <div className="mx-auto w-[92%] max-w-[1180px]">{children}</div>
    </main>
  )
}

export function Loading({ lang }: { lang: Lang }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 tracking-tight">
      <div className="flex items-end gap-1">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="w-12 animate-bounce sm:w-16" style={{ animationDelay: `${i * 0.12}s`, animationDuration: '1.1s' }}>
            <Mascot index={i} />
          </div>
        ))}
      </div>
      <p className="!text-base font-medium text-stone-500">{COPY[lang].waking}</p>
      <div className="h-1 w-40 overflow-hidden rounded-full bg-black/10">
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
    <section className="pt-8 text-left sm:pt-12">
      <style>{`@keyframes agent-float{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-10px) rotate(1.5deg)}}@media (prefers-reduced-motion:reduce){.agent-float{animation:none!important}}`}</style>
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-14">
        <div>
          <span className="inline-block rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold tracking-wide text-stone-500">
            {t.simulated}
          </span>
          {hi ? (
            <h1 className="mt-6 max-w-[18ch] !text-[clamp(32px,4vw,56px)] font-bold !leading-[1.3] !tracking-normal [font-family:'Noto_Sans_Devanagari_Variable',sans-serif]">
              <span className="block">{t.heroA}</span>
              <span className="block font-semibold text-[#fa4e23]">{t.heroB}</span>
            </h1>
          ) : (
            <h1 className="mt-5 max-w-2xl text-[clamp(42px,5.2vw,68px)] leading-[1.02]">
              {t.heroA} <em>{t.heroB}</em>
            </h1>
          )}
        </div>
        <div className="relative overflow-hidden rounded-[32px] border border-black/[0.07] bg-white p-5 shadow-[0_18px_50px_rgba(25,24,21,0.08)] sm:p-7">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full border border-dashed border-[#fa4e23]/25" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-[#fff3e8]" />
          <div className="relative grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-5">
            {TEAM.map((a, i) => (
              <div key={a.name} className="min-w-0 text-center">
                <div
                  className="agent-float mx-auto w-full max-w-[104px]"
                  style={{ animation: `agent-float ${3.4 + i * 0.28}s ease-in-out ${i * 0.18}s infinite` }}
                >
                  <Mascot index={i} />
                </div>
                <div className="mt-1 text-sm font-bold leading-snug">{a.name}</div>
                <div className={`text-xs text-stone-500 ${hi ? 'leading-[1.55]' : 'leading-snug'}`}>{hi ? a.hi : a.en}</div>
              </div>
            ))}
          </div>
          <p className={`relative mt-6 border-t border-black/10 pt-4 !text-[15px] !text-stone-600 ${hi ? 'leading-[1.7]' : 'leading-relaxed'}`}>
            {judge ? t.judgeHeroSub : t.heroSub}
          </p>
        </div>
      </div>
    </section>
  )
}

export function StepCard({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 grid gap-6 rounded-[28px] border border-black/[0.07] bg-white p-6 text-left shadow-[0_2px_24px_rgba(25,24,21,0.05)] sm:p-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:p-10">
      <div className="lg:sticky lg:top-8 lg:self-start">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#191815] text-sm font-bold text-white">{n}</span>
        <h2 className="!m-0 mt-4 !text-[26px] leading-[1.25]">{title}</h2>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

export type Quote = { supplier: string; landedPaise: number; claimedLandedPaise: number | null; blocked: boolean; pooledOnly: boolean }
export type Trace = { agent: string; job: string; detail: string }

export function Quotes({ lang, quotes }: { lang: Lang; quotes: Quote[] }) {
  const t = COPY[lang]
  const ordered = [...quotes].sort((a, b) => Number(a.blocked) - Number(b.blocked) || a.landedPaise - b.landedPaise)
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {ordered.map((q) => (
        <div
          key={q.supplier}
          className={`rounded-3xl p-5 ${q.blocked ? 'bg-[#fdf0ec] text-stone-500' : q.pooledOnly ? 'bg-[#191815] text-white' : 'bg-[#f9f6f1]'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{q.supplier}</span>
            {q.blocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fa4e23] px-2 py-0.5 text-[11px] font-bold text-white">
                <ShieldCheck size={12} /> {t.blocked}
              </span>
            )}
          </div>
          <div className={`mt-2 text-4xl font-bold tracking-tight ${q.blocked ? 'line-through decoration-[#fa4e23]/60 decoration-2' : ''}`}>
            {rupees(q.landedPaise)}
          </div>
          <div className={`mt-1 text-sm ${q.pooledOnly ? 'text-white/60' : 'text-stone-500'}`}>
            {q.blocked
              ? `${t.claimed} ${rupees(q.claimedLandedPaise || 0)}`
              : q.pooledOnly ? t.pooled : t.solo}
          </div>
        </div>
      ))}
    </div>
  )
}

export function TraceList({ lang, trace }: { lang: Lang; trace: Trace[] }) {
  const t = COPY[lang]
  return (
    <details className="group mt-6">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-stone-500 hover:text-black">
        {t.how}
        <span className="transition group-open:rotate-90">›</span>
      </summary>
      <ol className="mt-4 space-y-0">
        {trace.map((s, i) => (
          <li key={s.agent} className="relative flex gap-4 pb-5 last:pb-0">
            {i < trace.length - 1 && <span className="absolute left-[19px] top-11 h-[calc(100%-40px)] w-px bg-black/10" />}
            <span className="w-10 shrink-0"><Mascot index={TEAM.findIndex((a) => a.name === s.agent)} /></span>
            <span className="pt-1">
              <span className="font-bold">{s.agent}</span>
              <span className="block text-[15px] leading-snug text-stone-500">{s.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </details>
  )
}

export function Decision({
  lang, summary, onListen, children,
}: {
  lang: Lang; summary: string; onListen: () => void; children?: React.ReactNode
}) {
  const t = COPY[lang]
  return (
    <div className="mt-6 rounded-3xl bg-[#fff3e8] p-6">
      <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#cd3912]">{t.decision}</div>
      <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-2">
        <span>
          <span className="block text-sm text-stone-500">{t.youSave}</span>
          <span className="text-5xl font-bold tracking-tight">₹1,100</span>
        </span>
        <span className="pb-1 text-stone-600">
          {t.total} <strong className="text-black">₹13,900</strong> · ₹13.90 {t.perJar}
        </span>
      </div>
      <p className="mt-4 !text-[16px] !text-stone-700">{summary}</p>
      <button type="button" onClick={onListen} className="btn black mt-4 !h-11 !text-[15px]">
        <Volume2 size={17} /> {t.listen}
      </button>
      {children}
    </div>
  )
}

export { Check, X }
