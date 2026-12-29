'use client'
import { useEffect, useState } from 'react'
import { ArrowLeft, Copy, ShieldCheck, Volume2 } from 'lucide-react'
import { Brand } from '../Home'
import Mascot from '../Mascot'
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
const agents = ['Lead', 'Sourcing', 'Negotiator', 'Pooling', 'Guard', 'Benchmark']
export default function JudgeDemo() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [lang, setLang] = useState('hi')
  useEffect(() => { fetch('/api/agent/judge-demo').then(async (r) => { if (!r.ok) throw Error('Demo unavailable'); setData(await r.json()) }).catch((e) => setError(e.message)) }, [])
  function suno() {
    if (!data?.hindiSummary || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const pack = data.regionalPacks[lang]
    const u = new SpeechSynthesisUtterance(data.hindiSummary)
    u.lang = pack.speechTag; u.rate = 0.92
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(pack.speechTag.slice(0, 2)))
    if (voice) u.voice = voice
    window.speechSynthesis.speak(u)
  }
  if (error) return <main className="p-10">{error}</main>
  if (!data) return <main className="p-10">Opening judge demo tour…</main>
  const pack = data.regionalPacks[lang]
  return (
    <main className="min-h-dvh pb-16 tracking-tight">
      <header className="flex items-center justify-between px-[5%] py-5 border-b border-black/10">
        <Brand />
        <a href="/login" className="flex items-center gap-2 font-medium text-sm"><ArrowLeft size={17} /> Sign in for your workspace</a>
      </header>
      <section className="max-w-[1180px] w-[92%] mx-auto pt-8 md:pt-12">
        <small>Judge demo tour · Read-only · Simulated suppliers · No login needed</small>
        <h1 className="text-[clamp(42px,6vw,82px)] leading-[1.02] mt-3 max-w-4xl">Sunita Didi tells her story once. <em>Six specialists</em> run the rest.</h1>
        <p className="max-w-3xl mt-5">{data.notice} Nothing here is saved, approved, ordered or sent.</p>
        <div className="flex flex-wrap gap-2 mt-5" aria-label="Language">
          {Object.values<any>(data.regionalPacks).map((p) => (
            <button key={p.code} type="button" onClick={() => setLang(p.code)} className={`btn !h-11 !text-base border border-black/20 ${lang === p.code ? 'black' : 'bg-white'}`}>{p.label}</button>
          ))}
        </div>
        <p className="mt-3 font-medium">{pack.simulatedNotice}</p>
        <div className="flex gap-2 overflow-x-auto py-6" aria-label="Six specialists">
          {agents.map((name, i) => (
            <div key={name} className="min-w-[132px] bg-white border border-black/10 rounded-3xl p-3 text-center">
              <div className="w-20 h-20 mx-auto"><Mascot index={i} /></div>
              <strong className="block mt-1">{name}</strong><span className="text-xs text-stone-500">Deterministic</span>
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-5 items-start">
          <section className="bg-white rounded-[28px] border border-black/10 p-5 md:p-7">
            <small>Step 1 · Her story, in her language</small>
            <h3 className="mt-2">“{data.story}”</h3>
            <dl className="mt-4 space-y-2">
              {data.proposals.map((p: any) => <div key={p.field} className="flex justify-between gap-4 border-b border-black/10 pb-2"><dt className="text-stone-600">{p.label}</dt><dd className="font-semibold text-right">{p.displayValue}</dd></div>)}
            </dl>
            <p className="mt-4 text-sm">Agent proposes memory. Owner confirms “Haan, sahi hai” in her own workspace before anything runs.</p>
            <div className="mt-5 bg-[#f9f6f1] rounded-3xl p-4">
              <strong>Reminders</strong>
              {data.reminders.map((r: any) => <p key={r.reminderType} className="mt-2 text-sm">{r.titleHi}<br /><span className="text-stone-600">{r.titleEn}</span></p>)}
            </div>
            <div className="mt-4 bg-[#f9f6f1] rounded-3xl p-4">
              <strong>Growth record example</strong>
              <p className="mt-2">Saved {rupees(data.growthExample.totalSavedPaise)} in this simulated pooled order. {data.growthExample.label}. {data.growthExample.creditReadinessNote}</p>
            </div>
          </section>
          <section className="bg-[#191815] text-white rounded-[28px] p-5 md:p-7">
            <small className="!text-white/60">Step 2 · Specialists work, Guard first</small>
            <h3 className="mt-2 text-white">{pack.guardBlockedPrefix}: Shree Packaging {rupees(1540)}</h3>
            <div className="mt-4 space-y-2">
              {data.trace.map((t: any) => (
                <div key={t.agent} className="bg-white/10 rounded-2xl p-3">
                  <div className="flex justify-between gap-3"><strong>{t.agent}</strong><span className="text-xs">{t.mode} · {t.durationMs} ms</span></div>
                  <div className="text-white/70 text-sm">{t.job}. {t.detail}</div>
                </div>
              ))}
            </div>
            <div className="grid sm:grid-cols-3 gap-3 mt-4">
              {data.quotes.map((q: any) => (
                <div key={q.supplier} className={`rounded-2xl p-4 ${q.blocked ? 'bg-red-950 border border-red-400' : 'bg-white text-black'}`}>
                  <strong>{q.supplier}</strong>
                  <div className="text-2xl font-bold mt-1">{rupees(q.landedPaise)}</div>
                  <div className="text-sm opacity-70">{q.blocked ? `${pack.guardBlockedPrefix}. Claimed ${rupees(q.claimedLandedPaise || 0)}.` : q.pooledOnly ? 'Pooled price' : 'Solo price'}</div>
                </div>
              ))}
            </div>
            <div className="bg-[#ffe3cf] text-black rounded-3xl p-4 mt-4">
              <strong>Aapka faisla · Pool {data.pool.founderCount} founders, {data.pool.totalUnits.toLocaleString('en-IN')} units</strong>
              <p className="mt-2">{data.hindiSummary}</p>
              <div className="flex flex-wrap gap-3 mt-3">
                <button type="button" onClick={suno} className="btn black !h-12"><Volume2 size={18} /> {pack.sunoLabel}</button>
                <button type="button" disabled className="btn !h-12 bg-green-700 text-white opacity-50" title="Read-only judge demo">{pack.approveLabel} · disabled in judge demo</button>
              </div>
              <p className="mt-3 text-sm flex gap-2"><ShieldCheck size={18} /> Read-only: approval, PO and sending are disabled here. In Sunita's workspace, only her “Haan” moves an order.</p>
            </div>
            <div className="bg-white text-black rounded-3xl p-4 mt-4">
              <strong>Supplier draft preview · never auto-sent</strong>
              <p className="mt-2 whitespace-pre-wrap">{data.draftPreview.bodyText}</p>
              <button type="button" className="btn !h-11 border border-black/20 bg-white mt-3" onClick={async () => { await navigator.clipboard.writeText(data.draftPreview.bodyText).catch(() => {}); setCopied(true) }}><Copy size={16} /> {copied ? 'Copied' : 'Copy draft'}</button>
            </div>
          </section>
        </div>
      </section>
    </main>
  )
}
