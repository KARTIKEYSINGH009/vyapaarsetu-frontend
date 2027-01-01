'use client'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { api } from '../request'
import { COPY, Decision, Hero, Loading, Quotes, Shell, StepCard, TraceList, whole, type AgentStatus, type Lang } from '../agent-ui'
import TinyAsrVoice from '../tinyasr-voice'

type Proposal = { id: string; field?: string; label: string; value?: unknown; displayValue: string }
const STORY = {
  en: 'I run a tailoring shop. I need 500 metres of cotton fabric, under ₹120 a metre including delivery and tax.',
  hi: 'मेरी सिलाई की दुकान है। 500 मीटर सूती कपड़ा चाहिए, कुल मिलाकर 120 रुपये प्रति मीटर से नीचे।',
}

export default function AgentFlow() {
  const [ready, setReady] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const [story, setStory] = useState('')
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
  const [quantityChip, setQuantityChip] = useState('')
  const [ceilingChip, setCeilingChip] = useState('')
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

  function editStory(v: string) {
    setStory(v)
    // Editing the story invalidates any confirmed memory/run built from it.
    if (storyId || proposals.length || confirmed || run) {
      setStoryId(''); setProposals([]); setConfirmed(false); setRun(null); setDecision(null); setDraft(null)
    }
  }
  function switchLang(l: Lang) {
    setLang(l)
    /* example stays a placeholder, never prefilled */
  }
  async function act(label: string, fn: () => Promise<void>) {
    setBusy(label); setError('')
    try { await fn() } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.') } finally { setBusy('') }
  }
  function voice(tag?: string) {
    const w = window as any
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition) return setError(lang === 'en' ? 'Voice is unavailable in this browser — typing works.' : 'इस ब्राउज़र में आवाज़ उपलब्ध नहीं है — लिखकर बताइए।')
    if (listening) { recognition.current?.abort(); return }
    const input = new Recognition(); recognition.current = input
    input.lang = tag || (lang === 'hi' ? 'hi-IN' : 'en-IN'); input.interimResults = false
    input.onresult = (e: any) => editStory(e.results[0][0].transcript)
    input.onerror = () => { setListening(false); setError(lang === 'en' ? 'Could not hear you. Try again, or type.' : 'सुनाई नहीं दिया। फिर कोशिश कीजिए, या लिखिए।') }
    input.onend = () => setListening(false)
    setError(''); setListening(true)
    try { input.start() } catch { setListening(false) }
  }
  function listen() {
    if (!run || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const text = lang === 'hi' ? run.hindiSummary : COPY.en.summary(run.best.supplier, { savingPaise: run.savingPaise, totalPaise: run.totalPaise, unitPaise: run.best.landedPaise, ceilingPaise: run.memory?.ceilingPaise, trapBlocked: run.guard?.trap?.blocked, trapPaise: run.guard?.trap?.landedPaise, trapName: run.guard?.trap?.supplier })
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
          id="story" value={story} onChange={(e) => editStory(e.target.value)} rows={3}
          placeholder={lang === 'hi' ? `उदाहरण: ${STORY.hi}` : `Example: ${STORY.en}`}
          className="mt-4 w-full rounded-[24px] border border-[#191815]/25 bg-white p-6 text-[19px] leading-relaxed tracking-[-0.02em] outline-none focus:border-[#fa4e23]"
        />
        <div className="mt-5">
          <TinyAsrVoice lang={lang} onTranscript={editStory} onFallback={(tag) => voice(tag)} />
          {listening && <p className="mt-2 !text-[14px] text-stone-500">{t.listening}</p>}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={!!busy} className="btn black"
            onClick={() => act('story', async () => {
              const d = await api('/api/agent/story', { method: 'POST', body: JSON.stringify({ story }) })
              setStoryId(d.storyId); setProposals(d.proposals); setConfirmed(false); setRun(null); setDecision(null); setDraft(null)
              setQuantityChip(String(d.memory?.quantity || '')); setCeilingChip(d.memory?.ceilingPaise ? String(d.memory.ceilingPaise / 100) : '')
            })}>
            {busy === 'story' ? t.thinking : t.understand}
          </button>
        </div>
        {proposals.length > 0 && (
          <div className="quote mt-10 !max-w-none rotate-[-1deg]">
            <strong>{t.understood}</strong>
            <dl className="mt-3">
              {proposals.map((p) => (
                <div key={p.id} className="flex justify-between gap-6 py-2.5">
                  <dt className="text-stone-500">{p.label}</dt>
                  <dd className="text-right font-semibold">{p.displayValue}</dd>
                </div>
              ))}
            </dl>
            {!confirmed && (quantityChip || ceilingChip) && (
              <div className="mt-5">
                <p className="font-semibold">Check the numbers we heard</p>
                <p className="mt-1 !text-[14px] text-stone-500">Edit either chip before confirming. Corrected numbers are saved as owner-corrected.</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <label className="flex items-center gap-2 rounded-full bg-[#f3efe6] px-4 py-2 font-semibold">Quantity
                    <input aria-label="Confirm quantity" type="number" min={0} value={quantityChip} onChange={(e) => setQuantityChip(e.target.value)} className="w-24 bg-transparent text-right outline-none" />
                  </label>
                  <label className="flex items-center gap-2 rounded-full bg-[#f3efe6] px-4 py-2 font-semibold">Max ₹ each
                    <input aria-label="Confirm maximum price per unit" type="number" min={0} step="0.01" value={ceilingChip} onChange={(e) => setCeilingChip(e.target.value)} className="w-24 bg-transparent text-right outline-none" />
                  </label>
                </div>
              </div>
            )}
            {!confirmed ? (
              <div className="mt-4 flex gap-3">
                <button disabled={!!busy} className="btn black flex-1"
                  onClick={() => act('confirm', async () => {
                    await api(`/api/agent/memory/${storyId}/confirm`, { method: 'POST', body: JSON.stringify({ decision: 'confirm', corrections: { quantity: quantityChip ? Math.max(0, parseInt(quantityChip, 10) || 0) : 0, ceilingPaise: ceilingChip ? Math.max(0, Math.round(parseFloat(ceilingChip) * 100) || 0) : 0 } }) })
                    setConfirmed(true)
                  })}><Check size={17} /> {t.confirm}</button>
                <button disabled={!!busy} className="btn outlineBtn"
                  onClick={() => act('reject', async () => {
                    await api(`/api/agent/memory/${storyId}/confirm`, { method: 'POST', body: JSON.stringify({ decision: 'reject' }) })
                    setProposals([])
                  })}><X size={17} /> {t.edit}</button>
              </div>
            ) : (
              <p className="mt-4 flex items-center gap-2 font-semibold text-[#cd3912]"><Check size={17} /> {t.saved}</p>
            )}
          </div>
        )}
      </StepCard>

      <StepCard
        n={2} title={t.step2} dark lang={lang}
        agentStatuses={(['Echo', 'Pico', 'Kito', 'Moss', 'Aster', 'Tally'] as const).map((): AgentStatus =>
          run ? 'done' : busy === 'run' ? 'working' : confirmed ? 'ready' : 'waiting')}
      >
        {!run ? (
          <>
            <p className="!text-[19px] !text-[#c9c6bf]">{confirmed && !quantityChip && !ceilingChip ? (lang === 'hi' ? 'आपका काम खरीदारी नहीं है, इसलिए कोई मात्रा या सीमा नहीं मांगी जाएगी। टीम आपके बताए काम से शुरू करेगी: ग्राहक, संदेश, मैच और रिकॉर्ड, हर कदम आपकी हाँ से।' : 'Your work is not buying, so no quantity or ceiling will be demanded. Your team starts from what you told us: customers, drafts, matches and records, every step with your yes.') : t.runHint}</p>
            {confirmed && !quantityChip && !ceilingChip ? (
              <a href="/dashboard" className="btn orange mt-6">{lang === 'hi' ? 'वर्कस्पेस खोलिए' : 'Open my workspace'}</a>
            ) : (
            <button disabled={!confirmed || !!busy} className="btn orange mt-6 disabled:opacity-35"
              onClick={() => act('run', async () => {
                const d = await api('/api/agent/run', { method: 'POST', body: JSON.stringify({ storyId }) })
                setRun(d); setDecision(null); setDraft(null); loadAudit()
              })}>
              {busy === 'run' ? t.running : t.run}
            </button>
            )}
          </>
        ) : (
          <>
            <Quotes lang={lang} quotes={run.quotes} pool={run.pool} />
            <Decision lang={lang} savingPaise={run.savingPaise} totalPaise={run.totalPaise} unitPaise={run.best.landedPaise} summary={lang === 'hi' ? run.hindiSummary : COPY.en.summary(run.best.supplier, { savingPaise: run.savingPaise, totalPaise: run.totalPaise, unitPaise: run.best.landedPaise, ceilingPaise: run.memory?.ceilingPaise, trapBlocked: run.guard?.trap?.blocked, trapPaise: run.guard?.trap?.landedPaise, trapName: run.guard?.trap?.supplier })} onListen={listen}>
              {!decision ? (
                <div className="mt-5 flex flex-wrap gap-3">
                  <button disabled={!!busy} className="btn orange flex-1"
                    onClick={() => act('approve', async () => {
                      const d = await api(`/api/agent/approvals/${run.approvalId}/decision`, { method: 'POST', body: JSON.stringify({ decision: 'approve' }) })
                      setDecision(d); loadAudit()
                    })}><Check size={17} /> {t.approve}</button>
                  <button disabled={!!busy} className="btn outlineBtn"
                    onClick={() => act('decline', async () => {
                      const d = await api(`/api/agent/approvals/${run.approvalId}/decision`, { method: 'POST', body: JSON.stringify({ decision: 'reject' }) })
                      setDecision(d); loadAudit()
                    })}>{t.decline}</button>
                </div>
              ) : decision.status === 'approved' ? (
                <div className="mt-6 border-t border-dashed border-[#888] pt-6">
                  <div className="flex items-center gap-2 font-bold"><Check size={18} className="text-[#cd3912]" /> {t.poDone} · {decision.purchaseOrder?.poNumber}</div>
                  <p className="mt-2 !text-[15px]">
                    {decision.purchaseOrder?.quantity?.toLocaleString('en-IN')} units · {decision.purchaseOrder?.supplierName} · {whole(decision.purchaseOrder?.totalPaise || 0)}
                  </p>
                  <p className="!text-sm">{t.poNote}</p>
                  {!draft ? (
                    <button disabled={!!busy} className="btn black mt-5"
                      onClick={() => act('draft', async () => {
                        const d = await api('/api/agent/drafts', { method: 'POST', body: JSON.stringify({ approvalId: run.approvalId, purpose: 'po_summary', channel: 'whatsapp', language: lang }) })
                        setDraft(d.draft)
                      })}>{t.makeDraft}</button>
                  ) : (
                    <details className="mt-4" open>
                      <summary className="cursor-pointer text-sm font-semibold text-stone-500">{t.draft} · {t.draftNote}</summary>
                      <p className="mt-3 whitespace-pre-wrap rounded-[18px] bg-white p-5 text-[15px] leading-relaxed text-[#191815]">{draft.bodyText}</p>
                      <button type="button" className="btn outlineBtn mt-4 !h-11 !text-[15px]"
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
            <div key={e.id} className="flex flex-wrap justify-between gap-2 pb-2">
              <span className="font-medium">{e.action}</span>
              <span className="text-stone-400">{new Date(e.createdAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN')}</span>
            </div>
          ))}
        </div>
      </details>
    </Shell>
  )
}
