'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Copy, Mic, ShieldCheck, Volume2, X } from 'lucide-react'
import { REGIONAL_PACKS, type LangCode } from '@/lib/regional-packs'
import { api } from '../request'
import { Brand } from '../Home'
import Mascot from '../Mascot'

type Proposal = { id: string; label: string; displayValue: string; source: string; status: string }
type Quote = { supplier: string; landedPaise: number; claimedLandedPaise: number | null; blocked: boolean; guardReason: string; pooledOnly: boolean }
type Trace = { agent: string; job: string; mode: string; detail: string; durationMs: number }
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
const agents = ['Lead', 'Sourcing', 'Negotiator', 'Pooling', 'Guard', 'Benchmark']

export default function AgentFlow() {
  const [ready, setReady] = useState(false)
  const [story, setStory] = useState('Main achar banati hoon. 1000 glass jars chahiye, 15 rupaye se neeche total milakar.')
  const [storyId, setStoryId] = useState('')
  const [provider, setProvider] = useState('')
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [run, setRun] = useState<any>(null)
  const [decision, setDecision] = useState<any>(null)
  const [audit, setAudit] = useState<any[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [listening, setListening] = useState(false)
  const [lang, setLang] = useState<LangCode>('hi')
  const [reminders, setReminders] = useState<any[]>([])
  const [growth, setGrowth] = useState<any>(null)
  const [draft, setDraft] = useState<any>(null)
  const [copied, setCopied] = useState(false)
  const pack = REGIONAL_PACKS[lang]
  const recognition = useRef<any>(null)

  useEffect(() => { api('/api/auth/me').then(async () => { setReady(true); const [r, g] = await Promise.allSettled([api('/api/agent/reminders'), api('/api/agent/growth')]); if (r.status === 'fulfilled') setReminders(r.value.reminders || []); if (g.status === 'fulfilled') setGrowth(g.value.growth) }).catch(() => location.replace('/login')) }, [])
  async function act(label: string, fn: () => Promise<void>) {
    setBusy(label); setError('')
    try { await fn() } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.') } finally { setBusy('') }
  }
  function voice() {
    const w = window as any
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition) return setError('Voice input is unavailable in this browser. Type your story instead.')
    if (listening) { recognition.current?.abort(); return }
    const input = new Recognition(); recognition.current = input
    input.lang = 'hi-IN'; input.interimResults = false
    input.onresult = (e: any) => setStory(e.results[0][0].transcript)
    input.onerror = () => { setListening(false); setError('Could not hear you. Try again or type your story.') }
    input.onend = () => setListening(false)
    setError(''); setListening(true)
    try { input.start() } catch { setListening(false); setError('Microphone not available.') }
  }
  function suno() {
    if (!run?.hindiSummary) return
    if (!('speechSynthesis' in window)) return setError('Audio read-back is unavailable in this browser. The Hindi summary is written below.')
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(run.hindiSummary)
    utterance.lang = pack.speechTag; utterance.rate = 0.92
    const hindiVoice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(pack.speechTag.slice(0, 2)))
    if (hindiVoice) utterance.voice = hindiVoice
    window.speechSynthesis.speak(utterance)
  }
  async function loadAudit() {
    const data = await api('/api/agent/audit'); setAudit(data.entries || [])
  }
  if (!ready) return <main className="p-10">Opening your personal agent…</main>
  return (
    <main className="min-h-dvh pb-16 tracking-tight">
      <header className="flex items-center justify-between px-[5%] py-5 border-b border-black/10">
        <Brand />
        <span className="flex items-center gap-4"><a href="/judge-demo" className="font-medium text-sm underline">Judge demo</a><a href="/dashboard" className="flex items-center gap-2 font-medium text-sm"><ArrowLeft size={17} /> Dashboard</a></span>
      </header>
      <section className="max-w-[1180px] w-[92%] mx-auto pt-8 md:pt-12">
        <small>Personal AI business agent · Simulated suppliers</small>
        <h1 className="text-[clamp(42px,6vw,82px)] leading-[1.02] mt-3 max-w-4xl">Tell your business story once. <em>Six specialists</em> run the rest.</h1>
        <p className="max-w-3xl mt-5">Speak or type in Hindi or English. The agent proposes memory, you confirm it, deterministic code calculates every rupee, and no order moves without your approval.</p>
        <div className="flex flex-wrap gap-2 mt-5" aria-label="Language">
          {Object.values(REGIONAL_PACKS).map((item) => (
            <button key={item.code} type="button" onClick={() => setLang(item.code)} className={`btn !h-11 !text-base border border-black/20 ${lang === item.code ? 'black' : 'bg-white'}`}>{item.label}</button>
          ))}
        </div>
        <p className="mt-3 font-medium">{pack.simulatedNotice}</p>
        {(reminders.length > 0 || growth) && (
          <div className="grid md:grid-cols-2 gap-4 mt-5">
            <div className="bg-white rounded-3xl border border-black/10 p-4">
              <strong>Reminders</strong>
              {reminders.length === 0 ? <p className="mt-2 text-sm">No reminders right now.</p> : reminders.map((r) => <p key={r.reminderType} className="mt-2 text-sm">{r.titleHi}<br /><span className="text-stone-600">{r.titleEn}</span></p>)}
            </div>
            <div className="bg-white rounded-3xl border border-black/10 p-4">
              <strong>Growth record</strong>
              <p className="mt-2 text-sm">Saved {rupees(growth?.totalSavedPaise || 0)} from approved simulated pooled orders in this workspace. {growth?.creditReadinessNote || ''}</p>
            </div>
          </div>
        )}
        <div className="flex gap-2 overflow-x-auto py-6" aria-label="Six specialists">
          {agents.map((name, i) => (
            <div key={name} className="min-w-[132px] bg-white border border-black/10 rounded-3xl p-3 text-center">
              <div className="w-20 h-20 mx-auto"><Mascot index={i} /></div>
              <strong className="block mt-1">{name}</strong>
              <span className="text-xs text-stone-500">Deterministic</span>
            </div>
          ))}
        </div>
        {error && <div role="alert" className="bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 mb-4">{error}</div>}

        <div className="grid lg:grid-cols-2 gap-5 items-start">
          <section className="bg-white rounded-[28px] border border-black/10 p-5 md:p-7">
            <small>Step 1 · Your story</small>
            <h3 className="mt-2">What do you sell, and what do you need?</h3>
            <label className="block text-sm font-medium mb-2" htmlFor="story">Business story</label>
            <textarea id="story" value={story} onChange={(e) => setStory(e.target.value)} rows={4} className="w-full rounded-2xl border border-black/15 bg-[#f9f6f1] p-4 text-lg" />
            <div className="flex flex-wrap gap-3 mt-4">
              <button type="button" onClick={voice} className="btn !h-12 !text-base border border-black/20 bg-white"><Mic size={18} /> {listening ? 'Listening… tap to stop' : 'Boliye · Speak Hindi'}</button>
              <button type="button" disabled={!!busy} onClick={() => act('story', async () => {
                const data = await api('/api/agent/story', { method: 'POST', body: JSON.stringify({ story }) })
                setStoryId(data.storyId); setProvider(data.provider); setProposals(data.proposals); setConfirmed(false); setRun(null); setDecision(null); setDraft(null)
              })} className="btn black !h-12 !text-base">{busy === 'story' ? 'Samajh rahe hain…' : 'Memory banao'}</button>
            </div>
            {proposals.length > 0 && (
              <div className="mt-6 bg-[#f9f6f1] rounded-3xl p-4">
                <strong>Maine ye samjha. Sahi hai?</strong>
                <p className="text-sm mt-1">Extraction: {provider === 'deterministic' || provider === 'deterministic_fallback' ? 'deterministic, honestly labelled' : provider}</p>
                <dl className="mt-3 space-y-2">
                  {proposals.map((p) => <div key={p.id} className="flex justify-between gap-4 border-b border-black/10 pb-2"><dt className="text-stone-600">{p.label}</dt><dd className="font-semibold text-right">{p.displayValue}</dd></div>)}
                </dl>
                {!confirmed ? (
                  <div className="flex gap-3 mt-4">
                    <button disabled={!!busy} className="btn black !h-12 flex-1 justify-center" onClick={() => act('confirm', async () => {
                      await api(`/api/agent/memory/${storyId}/confirm`, { method: 'POST', body: JSON.stringify({ decision: 'confirm' }) }); setConfirmed(true)
                    })}><Check size={18} /> Haan, sahi hai</button>
                    <button disabled={!!busy} className="btn !h-12 border border-black/20 bg-white" onClick={() => act('reject', async () => {
                      await api(`/api/agent/memory/${storyId}/confirm`, { method: 'POST', body: JSON.stringify({ decision: 'reject' }) }); setProposals([])
                    })}><X size={18} /> Nahi</button>
                  </div>
                ) : <p className="mt-4 font-semibold text-green-800">Memory confirmed and saved.</p>}
              </div>
            )}
          </section>

          <section className="bg-[#191815] text-white rounded-[28px] p-5 md:p-7">
            <small className="!text-white/60">Step 2 · Specialists work</small>
            <h3 className="mt-2 text-white">Guard first. Approval always.</h3>
            <p className="!text-white/70">Simulated PackPro, JarWala and Shree Packaging offers. Pool: 5 founders, 5,000 units.</p>
            <button disabled={!confirmed || !!busy} onClick={() => act('run', async () => {
              const data = await api('/api/agent/run', { method: 'POST', body: JSON.stringify({ storyId }) }); setRun(data); setDecision(null); setDraft(null); await loadAudit().catch(() => {})
            })} className="btn !h-12 !text-base bg-[#fa4e23] text-white mt-4 disabled:opacity-40">{busy === 'run' ? 'Specialists working…' : 'Agents ko kaam do'}</button>
            {run && (
              <div className="mt-6 space-y-4">
                <div className="space-y-2">
                  {(run.trace as Trace[]).map((t) => (
                    <div key={t.agent} className="bg-white/10 rounded-2xl p-3">
                      <div className="flex justify-between gap-3"><strong>{t.agent}</strong><span className="text-xs">{t.mode} · {t.durationMs} ms</span></div>
                      <div className="text-white/70 text-sm">{t.job}. {t.detail}</div>
                    </div>
                  ))}
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  {(run.quotes as Quote[]).map((q) => (
                    <div key={q.supplier} className={`rounded-2xl p-4 ${q.blocked ? 'bg-red-950 border border-red-400' : 'bg-white text-black'}`}>
                      <strong>{q.supplier}</strong>
                      <div className="text-2xl font-bold mt-1">{rupees(q.landedPaise)}</div>
                      <div className="text-sm opacity-70">{q.blocked ? `Blocked. Claimed ${rupees(q.claimedLandedPaise || 0)}.` : q.pooledOnly ? 'Pooled price' : 'Solo price'}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#ffe3cf] text-black rounded-3xl p-4">
                  <strong>Aapka faisla</strong>
                  <p className="mt-2">{run.hindiSummary}</p>
                  <button type="button" onClick={suno} className="btn black !h-12 mt-3"><Volume2 size={18} /> {pack.sunoLabel}</button>
                  {!decision ? (
                    <div className="flex gap-3 mt-3">
                      <button disabled={!!busy} className="btn !h-12 flex-1 justify-center bg-green-700 text-white" onClick={() => act('approve', async () => {
                        const data = await api(`/api/agent/approvals/${run.approvalId}/decision`, { method: 'POST', body: JSON.stringify({ decision: 'approve' }) }); setDecision(data); await loadAudit().catch(() => {})
                      })}><Check size={18} /> {pack.approveLabel} · Haan, order bhejo</button>
                      <button disabled={!!busy} className="btn !h-12 border border-black/20 bg-white" onClick={() => act('decline', async () => {
                        const data = await api(`/api/agent/approvals/${run.approvalId}/decision`, { method: 'POST', body: JSON.stringify({ decision: 'reject' }) }); setDecision(data); await loadAudit().catch(() => {})
                      })}><X size={18} /> Nahi</button>
                    </div>
                  ) : decision.status === 'approved' ? (
                    <div className="mt-4 bg-white rounded-2xl p-4">
                      <strong>Simulated PO {decision.purchaseOrder?.poNumber}</strong>
                      <p>{decision.purchaseOrder?.quantity?.toLocaleString('en-IN')} jars from {decision.purchaseOrder?.supplierName} at {rupees(decision.purchaseOrder?.landedPaise || 0)}. Total {rupees(decision.purchaseOrder?.totalPaise || 0)}. Saved {rupees(decision.purchaseOrder?.savingPaise || 0)}.</p>
                      <p className="text-sm">Growth record saved for SHG or bank review. No real order or payment was made.</p>
                      {!draft ? (
                        <button disabled={!!busy} className="btn black !h-11 mt-3" onClick={() => act('draft', async () => {
                          const data = await api('/api/agent/drafts', { method: 'POST', body: JSON.stringify({ approvalId: run.approvalId, purpose: 'po_summary', channel: 'whatsapp', language: lang === 'en' ? 'en' : 'hi' }) }); setDraft(data.draft)
                        })}>{busy === 'draft' ? 'Draft ban raha hai…' : 'Supplier draft banao'}</button>
                      ) : (
                        <div className="mt-3 bg-[#f9f6f1] rounded-2xl p-3">
                          <strong>Supplier draft · never auto-sent</strong>
                          <p className="mt-2 whitespace-pre-wrap text-sm">{draft.bodyText}</p>
                          <button type="button" className="btn !h-11 border border-black/20 bg-white mt-3" onClick={async () => { await navigator.clipboard.writeText(draft.bodyText).catch(() => {}); setCopied(true) }}><Copy size={16} /> {copied ? 'Copied' : 'Copy draft'}</button>
                        </div>
                      )}
                    </div>
                  ) : <p className="mt-4 font-semibold">Rejected. No order created.</p>}
                </div>
              </div>
            )}
          </section>
        </div>

        <details className="mt-5 bg-white rounded-[28px] border border-black/10 p-5 md:p-7" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) loadAudit().catch((err) => setError(err.message)) }}>
          <summary className="font-bold text-lg flex items-center !justify-start gap-2"><ShieldCheck size={20} /> Dekhein hisaab kaise hua · Audit</summary>
          <p className="mt-2">Real workspace audit rows. LLM never calculates money; deterministic TypeScript does.</p>
          <div className="mt-4 space-y-2">
            {audit.length === 0 ? <p>No agent audit rows yet.</p> : audit.map((entry) => (
              <div key={entry.id} className="border-b border-black/10 pb-2 text-sm">
                <strong>{entry.action}</strong> · {new Date(entry.createdAt).toLocaleString('en-IN')} · {entry.actorLabel}
                <div className="text-stone-500 break-all">Hash {String(entry.integrityHash).slice(0, 16)}…</div>
              </div>
            ))}
          </div>
        </details>
      </section>
    </main>
  )
}
