'use client'
import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { COPY, Decision, Hero, Loading, Quotes, Shell, StepCard, TraceList, type Lang } from '../agent-ui'

export default function JudgeDemo() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const t = COPY[lang]
  useEffect(() => {
    fetch('/api/agent/judge-demo')
      .then(async (r) => { if (!r.ok) throw Error('Demo unavailable'); setData(await r.json()) })
      .catch((e) => setError(e.message))
  }, [])
  function listen() {
    if (!data || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(lang === 'hi' ? data.hindiSummary : COPY.en.summary(data.best.supplier))
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'; u.rate = 0.94
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(u.lang.slice(0, 2)))
    if (v) u.voice = v
    window.speechSynthesis.speak(u)
  }
  if (error) return <main className="p-10 text-center">{error}</main>
  if (!data) return <Loading lang={lang} />
  return (
    <Shell lang={lang} setLang={setLang} right={
      <a href="/login" className="text-sm font-medium text-stone-500 hover:text-black">{t.signIn}</a>
    }>
      <Hero lang={lang} judge />

      <StepCard n={1} title={t.step1}>
        <blockquote className="text-[clamp(22px,3.4vw,32px)] font-semibold leading-snug tracking-tight">
          “{lang === 'hi' ? data.story : 'I make pickles. I need 1,000 glass jars, under ₹15 each including delivery and tax.'}”
        </blockquote>
        <dl className="mt-5">
          {data.proposals.map((p: any) => (
            <div key={p.field} className="flex justify-between gap-6 border-b border-black/[0.06] py-2.5 last:border-0">
              <dt className="text-stone-500">{p.label}</dt>
              <dd className="text-right font-semibold">{p.displayValue}</dd>
            </div>
          ))}
        </dl>
      </StepCard>

      <StepCard n={2} title={t.step2}>
        <Quotes lang={lang} quotes={data.quotes} />
        <Decision lang={lang} summary={lang === 'hi' ? data.hindiSummary : COPY.en.summary(data.best.supplier)} onListen={listen}>
          <p className="mt-5 text-sm text-stone-500">{t.judgeNote}</p>
        </Decision>
        <TraceList lang={lang} trace={data.trace} />
        <details className="group mt-6">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-stone-500 hover:text-black">
            {t.draft} <span className="transition group-open:rotate-90">›</span>
          </summary>
          <p className="mt-1 !text-sm">{t.draftNote}</p>
          <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-[#f9f6f1] p-4 text-[15px] leading-relaxed">{data.draftPreview.bodyText}</p>
          <button type="button" className="btn mt-3 !h-10 border border-black/15 bg-white !text-sm"
            onClick={async () => { await navigator.clipboard.writeText(data.draftPreview.bodyText).catch(() => {}); setCopied(true) }}>
            <Copy size={15} /> {copied ? t.copied : t.copy}
          </button>
        </details>
      </StepCard>

      {data.reminders?.[0] && (
        <p className="mt-8 px-2 text-sm text-stone-500">
          <strong className="text-black">{t.reminder}:</strong> {lang === 'hi' ? data.reminders[0].titleHi : data.reminders[0].titleEn}
        </p>
      )}
    </Shell>
  )
}
