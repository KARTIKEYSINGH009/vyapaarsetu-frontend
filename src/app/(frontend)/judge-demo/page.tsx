'use client'
import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { COPY, Decision, Hero, Loading, Quotes, Shell, StepCard, TraceList, type Lang } from '../agent-ui'
import TinyAsrVoice from '../tinyasr-voice'

export default function JudgeDemo() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const [heard, setHeard] = useState('')
  const [voiceNote, setVoiceNote] = useState('')
  const t = COPY[lang]
  useEffect(() => {
    fetch('/api/agent/judge-demo')
      .then(async (r) => { if (!r.ok) throw Error('Demo unavailable'); setData(await r.json()) })
      .catch((e) => setError(e.message))
  }, [])
  function listen() {
    if (!data || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(lang === 'hi' ? data.hindiSummary : COPY.en.summary(data.best.supplier, { savingPaise: data.savingPaise, totalPaise: data.totalPaise, unitPaise: data.best.landedPaise, ceilingPaise: data.memory?.ceilingPaise, shreeBlocked: data.quotes?.find((q: any) => q.supplier === 'Shree Packaging')?.blocked }))
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'; u.rate = 0.94
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(u.lang.slice(0, 2)))
    if (v) u.voice = v
    window.speechSynthesis.speak(u)
  }
  if (error) return <main className="p-10 text-center">{error}</main>
  if (!data) return <Loading lang={lang} />
  return (
    <Shell lang={lang} setLang={setLang} right={
      <a href="/login" className="hidden text-[15px] font-medium text-[#56544f] hover:text-[#fa4e23] sm:block">{t.signIn}</a>
    }>
      <Hero lang={lang} judge />

      <StepCard n={1} title={t.step1}>
        <blockquote className="text-[clamp(30px,3.6vw,46px)] font-[620] leading-[1.12] tracking-[-0.05em]">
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
        <div className="mt-8 border-t border-[#191815]/15 pt-6">
          <small>{lang === 'hi' ? 'खुद आज़माइए · डिवाइस पर आवाज़' : 'Try it yourself · on-device voice'}</small>
          <p className="mb-4 mt-2 !text-[15px] text-stone-500">
            {lang === 'hi'
              ? 'अपनी भाषा में बोलिए — TinyASR इसी डिवाइस पर लिखेगा। यहाँ कुछ भी सेव या भेजा नहीं जाता।'
              : 'Speak in your language — TinyASR transcribes on this device. Nothing here is saved or sent.'}
          </p>
          <TinyAsrVoice lang={lang} onTranscript={setHeard}
            onFallback={() => setVoiceNote(lang === 'hi' ? 'ब्राउज़र आवाज़ जज डेमो में उपलब्ध नहीं है — एजेंट फ्लो में आज़माइए।' : 'Browser voice is not used in the read-only judge demo — try it in the agent flow.')} />
          {heard && <blockquote className="mt-5 text-[clamp(22px,2.6vw,32px)] font-[620] leading-[1.25] tracking-[-0.04em]">“{heard}”</blockquote>}
          {voiceNote && <p className="mt-3 !text-[14px] text-stone-500">{voiceNote}</p>}
        </div>
      </StepCard>

      <StepCard n={2} title={t.step2} dark>
        <Quotes lang={lang} quotes={data.quotes} pool={data.pool} />
        <Decision lang={lang} savingPaise={data.savingPaise} totalPaise={data.totalPaise} unitPaise={data.best.landedPaise} summary={lang === 'hi' ? data.hindiSummary : COPY.en.summary(data.best.supplier, { savingPaise: data.savingPaise, totalPaise: data.totalPaise, unitPaise: data.best.landedPaise, ceilingPaise: data.memory?.ceilingPaise, shreeBlocked: data.quotes?.find((q: any) => q.supplier === 'Shree Packaging')?.blocked })} onListen={listen}>
          <p className="mt-6 !text-[15px] !text-[#56544f]">{t.judgeNote}</p>
        </Decision>
        <TraceList lang={lang} trace={data.trace} />
        <details className="group mt-6">
          <summary className="!justify-start gap-3 !py-4 !text-[17px] text-[#c9c6bf] hover:text-white">
            {t.draft} <span className="transition group-open:rotate-90">›</span>
          </summary>
          <p className="mt-1 !text-[15px] !text-[#c9c6bf]">{t.draftNote}</p>
          <p className="mt-3 whitespace-pre-wrap rounded-[18px] bg-white p-5 text-[15px] leading-relaxed text-[#191815]">{data.draftPreview.bodyText}</p>
          <button type="button" className="btn outlineBtn mt-4 !h-11 !text-[15px] !text-[#191815]"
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
