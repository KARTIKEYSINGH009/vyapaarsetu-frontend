'use client'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Mic, X } from 'lucide-react'
import { api } from '../request'
import { COPY, Decision, Hero, Loading, Quotes, Shell, StepCard, TraceList, whole, type Lang } from '../agent-ui'

type Proposal = { id: string; label: string; displayValue: string }
const STORY = {
  en: 'I make pickles. I need 1,000 glass jars, under ₹15 each including delivery and tax.',
  hi: 'Main achar banati hoon. 1000 glass jars chahiye, 15 rupaye se neeche total milakar.',
}

export default function AgentFlow() {
  const [ready, setReady] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const [story, setStory] = useState(STORY.en)
  const [storyId, setStoryId] = useState('')
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [run, setRun] = useState<any>(null)
  const [decision, setDecision] = useState<any>(null)
  const [audit, setAudit] = useState<any[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [listening, setListening] = useState(false)
  const [reminder, setReminder] = useState('')
  const [saved, setSaved] = useState<number | null>(null)
  const [draft, setDraft] = useState<any>(null)
  const [copied, setCopied] = useState(false)
  const recognition = useRef<any>(null)
  const t = COPY[lang]

  useEffect(() => {
    api('/api/auth/me')
      .then(async () => {
        setReady(true)
        const [r, g] = await Promise.allSettled([api('/api/agent/reminders'), api('/api/agent/growth')])
        if (r.status === 'fulfilled' && r.value.reminders?.[0]) setReminder(r.value.reminders[0])
        if (g.status === 'fulfilled') setSaved(g.value.growth?.totalSavedPaise ?? null)
      })
      .catch(() => location.replace('/login'))
  }, [])

  function switchLang(l: Lang) {
    setLang(l)
    if (story === STORY.en || story === STORY.hi) setStory(STORY[l])
  }
  async function act(label: string, fn: () => Promise<void>) {
    setBusy(label); setError('')
    try { await fn() } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.') } finally { setBusy('') }
  }
  function voice() {
    const w = window as any
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition) return setError(lang === 'en' ? 'Voice is unavailable in this browser — typing works.' : 'इस ब्राउज़र में आवाज़ उपलब्ध नहीं है — लिखकर बताइए।')
    if (listening) { recognition.current?.abort(); return }
    const input = new Recognition(); recognition.current = input
    input.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'; input.interimResults = false
    input.onresult = (e: any) => setStory(e.results[0][0].transcript)
    input.onerror = () => { setListening(false); setError(lang === 'en' ? 'Could not hear you. Try again, or type.' : 'सुनाई नहीं दिया। फिर कोशिश कीजिए, या लिखिए।') }
    input.onend = () => setListening(false)
    setError(''); setListening(true)
    try { input.start() } catch { setListening(false) }
  }
  function listen() {
    if (!run || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const text = lang === 'hi' ? run.hindiSummary : COPY.en.summary(run.best.supplier)
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'; u.rate = 0.94
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(u.lang.slice(0, 2)))
    if (v) u.voice = v
    window.speechSynthesis.speak(u)
  }
  const loadAudit = () => api('/api/agent/audit').then((d) => setAudit(d.entries || [])).catch(() => {})

  if (!ready) return <Loading lang={lang} />
  return (
    <Shell lang={lang} setLang={switchLang} right={<>
      <a href="/judge-demo" className="hidden text-sm font-medium text-stone-500 hover:text-black sm:block">{t.judgeDemo}</a>
      <a href="/dashboard" className="text-sm font-medium text-stone-500 hover:text-black">{t.dashboard}</a>
    </>}>
      <Hero lang={lang} />
      {error && <div role="alert" className="mt-8 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-800">{error}</div>}

      <StepCard n={1} title={t.step1}>
        <label className="block text-[17px] font-medium" htmlFor="story">{t.storyQ}</label>
        <textarea
          id="story" value={story} onChange={(e) => setStory(e.target.value)} rows={3}
          className="mt-3 w-full rounded-3xl border border-black/10 bg-[#f9f6f1] p-5 text-lg leading-relaxed outline-none focus:border-black/30"
        />
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={voice} className="btn !h-12 border border-black/15 bg-white !text-[15px]">
            <Mic size={17} /> {listening ? t.listening : t.speak}
          </button>
          <button type="button" disabled={!!busy} className="btn black !h-12 !text-[15px]"
            onClick={() => act('story', async () => {
              const d = await api('/api/agent/story', { method: 'POST', body: JSON.stringify({ story }) })
              setStoryId(d.storyId); setProposals(d.proposals); setConfirmed(false); setRun(null); setDecision(null); setDraft(null)
            })}>
            {busy === 'story' ? t.thinking : t.understand}
          </button>
        </div>
        {proposals.length > 0 && (
          <div className="mt-6 rounded-3xl bg-[#f9f6f1] p-5">
            <div className="font-bold">{t.understood}</div>
            <dl className="mt-3">
              {proposals.map((p) => (
                <div key={p.id} className="flex justify-between gap-6 border-b border-black/[0.06] py-2.5 last:border-0">
                  <dt className="text-stone-500">{p.label}</dt>
                  <dd className="text-right font-semibold">{p.displayValue}</dd>
                </div>
              ))}
            </dl>
            {!confirmed ? (
              <div className="mt-4 flex gap-3">
                <button disabled={!!busy} className="btn black !h-12 flex-1 justify-center !text-[15px]"
                  onClick={() => act('confirm', async () => {
                    await api(`/api/agent/memory/${storyId}/confirm`, { method: 'POST', body: JSON.stringify({ decision: 'confirm' }) })
                    setConfirmed(true)
                  })}><Check size={17} /> {t.confirm}</button>
                <button disabled={!!busy} className="btn !h-12 border border-black/15 bg-white !text-[15px]"
                  onClick={() => act('reject', async () => {
                    await api(`/api/agent/memory/${storyId}/confirm`, { method: 'POST', body: JSON.stringify({ decision: 'reject' }) })
                    setProposals([])
                  })}><X size={17} /> {t.edit}</button>
              </div>
            ) : (
              <p className="mt-4 flex items-center gap-2 font-semibold text-green-800"><Check size={17} /> {t.saved}</p>
            )}
          </div>
        )}
      </StepCard>

      <StepCard n={2} title={t.step2}>
        {!run ? (
          <>
            <p className="!text-[16px]">{t.runHint}</p>
            <button disabled={!confirmed || !!busy} className="btn mt-4 !h-12 bg-[#fa4e23] !text-[15px] text-white disabled:opacity-35"
              onClick={() => act('run', async () => {
                const d = await api('/api/agent/run', { method: 'POST', body: JSON.stringify({ storyId }) })
                setRun(d); setDecision(null); setDraft(null); loadAudit()
              })}>
              {busy === 'run' ? t.running : t.run}
            </button>
          </>
        ) : (
          <>
            <Quotes lang={lang} quotes={run.quotes} />
            <Decision lang={lang} summary={lang === 'hi' ? run.hindiSummary : COPY.en.summary(run.best.supplier)} onListen={listen}>
              {!decision ? (
                <div className="mt-5 flex flex-wrap gap-3">
                  <button disabled={!!busy} className="btn !h-12 flex-1 justify-center bg-green-700 !text-[15px] text-white"
                    onClick={() => act('approve', async () => {
                      const d = await api(`/api/agent/approvals/${run.approvalId}/decision`, { method: 'POST', body: JSON.stringify({ decision: 'approve' }) })
                      setDecision(d); loadAudit()
                    })}><Check size={17} /> {t.approve}</button>
                  <button disabled={!!busy} className="btn !h-12 border border-black/15 bg-white !text-[15px]"
                    onClick={() => act('decline', async () => {
                      const d = await api(`/api/agent/approvals/${run.approvalId}/decision`, { method: 'POST', body: JSON.stringify({ decision: 'reject' }) })
                      setDecision(d); loadAudit()
                    })}>{t.decline}</button>
                </div>
              ) : decision.status === 'approved' ? (
                <div className="mt-5 rounded-3xl bg-white p-5">
                  <div className="flex items-center gap-2 font-bold"><Check size={18} className="text-green-700" /> {t.poDone} · {decision.purchaseOrder?.poNumber}</div>
                  <p className="mt-2 !text-[15px]">
                    {decision.purchaseOrder?.quantity?.toLocaleString('en-IN')} jars · {decision.purchaseOrder?.supplierName} · {whole(decision.purchaseOrder?.totalPaise || 0)}
                  </p>
                  <p className="!text-sm">{t.poNote}</p>
                  {!draft ? (
                    <button disabled={!!busy} className="btn black mt-4 !h-11 !text-[15px]"
                      onClick={() => act('draft', async () => {
                        const d = await api('/api/agent/drafts', { method: 'POST', body: JSON.stringify({ approvalId: run.approvalId, purpose: 'po_summary', channel: 'whatsapp', language: lang }) })
                        setDraft(d.draft)
                      })}>{t.makeDraft}</button>
                  ) : (
                    <details className="mt-4" open>
                      <summary className="cursor-pointer text-sm font-semibold text-stone-500">{t.draft} · {t.draftNote}</summary>
                      <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-[#f9f6f1] p-4 text-[15px] leading-relaxed">{draft.bodyText}</p>
                      <button type="button" className="btn mt-3 !h-10 border border-black/15 bg-white !text-sm"
                        onClick={async () => { await navigator.clipboard.writeText(draft.bodyText).catch(() => {}); setCopied(true) }}>
                        <Copy size={15} /> {copied ? t.copied : t.copy}
                      </button>
                    </details>
                  )}
                </div>
              ) : (
                <p className="mt-5 font-semibold">{t.rejected}</p>
              )}
            </Decision>
            <TraceList lang={lang} trace={run.trace} />
          </>
        )}
      </StepCard>

      {(reminder || saved !== null) && (
        <div className="mt-8 flex flex-wrap gap-x-10 gap-y-2 px-2 text-sm text-stone-500">
          {reminder && <span><strong className="text-black">{t.reminder}:</strong> {lang === 'hi' ? (reminder as any).titleHi : (reminder as any).titleEn}</span>}
          {saved !== null && <span><strong className="text-black">{t.growth}:</strong> {whole(saved)}</span>}
        </div>
      )}

      <details className="group mt-6 px-2" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) loadAudit() }}>
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-stone-500 hover:text-black">
          {t.audit} <span className="transition group-open:rotate-90">›</span>
        </summary>
        <p className="mt-2 !text-sm">{t.auditNote}</p>
        <div className="mt-3 space-y-2 text-sm">
          {audit.map((e) => (
            <div key={e.id} className="flex flex-wrap justify-between gap-2 border-b border-black/[0.06] pb-2">
              <span className="font-medium">{e.action}</span>
              <span className="text-stone-400">{new Date(e.createdAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN')}</span>
            </div>
          ))}
        </div>
      </details>
    </Shell>
  )
}
