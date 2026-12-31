'use client'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, ShieldCheck, X } from 'lucide-react'
import { COPY, Decision, Hero, Loading, Quotes, Shell, StepCard, TEAM, whole, rupees, type AgentStatus, type Lang } from '../agent-ui'
import Mascot from '../Mascot'
import TinyAsrVoice from '../tinyasr-voice'
import Board from '../Board'

const STORY = {
  en: 'I make pickles. I need 1,000 glass jars, under ₹15 each including delivery and tax.',
  hi: 'मैं अचार बनाती हूँ। मुझे 1,000 काँच के जार चाहिए, डिलीवरी और टैक्स मिलाकर ₹15 से नीचे।',
}
type Phase = 'story' | 'understood' | 'confirmed' | 'running' | 'decision' | 'approved' | 'declined'
type Knowledge = { business: string; item: string; quantity: number; ceilingPaise: number }
function parseStory(text: string): Knowledge {
  const qtyMatch = text.match(/([\d,]+)\s*(glass jars|jars|units|pieces|bottles|boxes|जार|इकाई)/i) || text.match(/([\d,]{3,})/)
  const quantity = qtyMatch ? parseInt(qtyMatch[1].replace(/,/g, ''), 10) : 1000
  const ceilMatch = text.match(/(?:under|below|max(?:imum)?|₹|rs\.?|rupaye|रुपये|से नीचे)[^\d]{0,12}([\d]+(?:\.\d{1,2})?)/i) || text.match(/([\d]+(?:\.\d{1,2})?)\s*(?:rupaye|रुपये|per|each|प्रति)/i)
  const ceilingPaise = ceilMatch ? Math.round(parseFloat(ceilMatch[1]) * 100) : 1500
  const bizMatch = text.match(/I (?:make|sell|run|own)\s+([^.,;]+)/i)
  const itemMatch = text.match(/(?:need|want|चाहिए)\s+(?:[\d,]+\s+)?([^.,;]+)/i)
  return {
    business: bizMatch ? bizMatch[1].trim() : 'Your business',
    item: itemMatch ? itemMatch[1].trim().replace(/\s+(under|below).*$/i, '') : 'glass jars',
    quantity: quantity > 0 ? quantity : 1000,
    ceilingPaise: ceilingPaise > 0 ? ceilingPaise : 1500,
  }
}

export default function JudgeDemo() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const [story, setStory] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [knowledge, setKnowledge] = useState<Knowledge | null>(null)
  const [phase, setPhase] = useState<Phase>('story')
  const [revealed, setRevealed] = useState(0)
  const [audit, setAudit] = useState<{ label: string; at: string }[]>([])
  const [voiceNote, setVoiceNote] = useState('')
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const t = COPY[lang]
  const hi = lang === 'hi'

  useEffect(() => {
    fetch('/api/agent/judge-demo')
      .then(async (r) => { if (!r.ok) throw Error('Demo unavailable'); setData(await r.json()) })
      .catch((e) => setError(e.message))
    return () => timers.current.forEach(clearTimeout)
  }, [])

  const log = (label: string) =>
    setAudit((a) => [...a, { label, at: new Date().toLocaleTimeString(hi ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }])

  function switchLang(l: Lang) {
    setLang(l)
    
  }
  function editStory(v: string) {
    setStory(v)
    if (phase !== 'story') { setPhase('story'); setRevealed(0); setAudit([]); setKnowledge(null) }
  }
  function understand() {
    if (!ownerName.trim() || !story.trim()) return
    setKnowledge(parseStory(story))
    setPhase('understood')
    log(hi ? 'कहानी पढ़ी गई — याद के प्रस्ताव तैयार' : 'Story read — memory proposals prepared')
  }
  function confirm() {
    setPhase('confirmed')
    log(hi ? `${ownerName} ने व्यापार की जानकारी पक्की की` : `${ownerName} confirmed the business knowledge`)
  }
  function run() {
    setPhase('running'); setRevealed(0)
    log(hi ? 'टीम काम पर — पक्की जानकारी के हिसाब से' : 'Team put to work — from confirmed knowledge only')
    data.trace.forEach((s: any, i: number) => {
      timers.current.push(setTimeout(() => {
        setRevealed(i + 1)
        log(`${s.agent}: ${s.detail}`)
        if (i === data.trace.length - 1) {
          timers.current.push(setTimeout(() => {
            setPhase('decision')
            log(hi ? `फ़ैसला ${ownerName} की हाँ का इंतज़ार कर रहा है` : `Decision waiting for ${ownerName}’s yes`)
          }, 650))
        }
      }, 750 * (i + 1)))
    })
  }
  function decide(ok: boolean) {
    setPhase(ok ? 'approved' : 'declined')
    log(ok
      ? (hi ? `${ownerName} ने हाँ कहा — सिम्युलेटेड ऑर्डर बना, कोई भुगतान नहीं` : `${ownerName} said yes — simulated order created, no payment`)
      : (hi ? `${ownerName} ने मना किया — कोई ऑर्डर नहीं बना` : `${ownerName} declined — no order created`))
  }
  function listen() {
    if (!data || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(hi ? summaryHi : summaryEn)
    u.lang = hi ? 'hi-IN' : 'en-IN'; u.rate = 0.94
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(u.lang.slice(0, 2)))
    if (v) u.voice = v
    window.speechSynthesis.speak(u)
  }

  if (error) return <main className="p-10 text-center">{error}</main>
  if (!data) return <Loading lang={lang} />

  const confirmed = ['confirmed', 'running', 'decision', 'approved', 'declined'].includes(phase)
  const worked = ['decision', 'approved', 'declined'].includes(phase)
  const needsYes = phase === 'decision' ? 1 : 0
  const k = knowledge || { business: 'Your business', item: 'glass jars', quantity: 1000, ceilingPaise: 1500 }
  const quotes = data.quotes.map((q: any) => ({ ...q, blocked: q.landedPaise > k.ceilingPaise }))
  const best = [...quotes].filter((q: any) => !q.blocked).sort((a: any, b: any) => a.landedPaise - b.landedPaise)[0] || data.best
  const totalPaise = best.landedPaise * k.quantity
  const savingPaise = Math.max(0, (k.ceilingPaise - best.landedPaise) * k.quantity)
  const pool = { founderCount: 5, totalUnits: k.quantity * 5 }
  const proposals = [
    { field: 'owner', label: hi ? 'मालिक' : 'Owner', displayValue: ownerName },
    { field: 'business', label: hi ? 'व्यापार' : 'Business', displayValue: k.business },
    { field: 'item', label: hi ? 'चाहिए' : 'Item needed', displayValue: k.item },
    { field: 'quantity', label: hi ? 'मात्रा' : 'Quantity', displayValue: k.quantity.toLocaleString('en-IN') },
    { field: 'ceiling', label: hi ? 'अधिकतम दाम' : 'Maximum total price', displayValue: `${rupees(k.ceilingPaise)} ${hi ? 'प्रति इकाई, डिलीवरी और टैक्स सहित' : 'each, delivery and tax included'}` },
  ]
  const rawSummary = COPY.en.summary(best.supplier, { savingPaise, totalPaise, unitPaise: best.landedPaise, ceilingPaise: k.ceilingPaise, shreeBlocked: quotes.find((q: any) => q.supplier === 'Shree Packaging')?.blocked })
  const summaryEn = `${ownerName}, ${rawSummary.charAt(0).toLowerCase()}${rawSummary.slice(1)}`
  const summaryHi = `${ownerName}, Guard ने ₹15.40 वाला दाम आपकी ${rupees(k.ceilingPaise)} सीमा से ऊपर होने पर रोका। Pool के साथ ${best.supplier} से ${rupees(best.landedPaise)} प्रति इकाई मिलेगा। कुल ${whole(totalPaise)}, बचत ${whole(savingPaise)}। क्या मैं ऑर्डर पक्का करूँ?`
  const savedPaise = phase === 'approved' ? savingPaise : 0
  const agentStatuses: AgentStatus[] = TEAM.map((_, i) => {
    if (worked) return 'done'
    if (phase === 'running') return i < revealed - 1 ? 'done' : i === Math.max(0, revealed - 1) ? 'working' : 'waiting'
    if (phase === 'confirmed') return 'ready'
    return 'waiting'
  })

  return (
    <Shell lang={lang} setLang={switchLang} right={
      <a href="/login" className="hidden text-[15px] font-medium text-[#56544f] hover:text-[#fa4e23] sm:block">{t.signIn}</a>
    }>
      <Hero lang={lang} judge />
      <h2 className="-mt-8 !text-[clamp(34px,3.6vw,54px)]">
        {ownerName.trim()
          ? (hi ? <>नमस्ते, <span className="font-semibold text-[#fa4e23]">{ownerName}।</span></> : <>Hello, <em>{ownerName}.</em></>)
          : (hi ? 'पहले अपना नाम बताइए।' : 'First, tell us your name.')}
      </h2>
      <p className="mb-2 mt-3 px-1 !text-[15px] text-stone-500">
        {hi
          ? 'आपका वर्कस्पेस, बिना लॉगिन — बिल्कुल साइन-इन जैसा अनुभव। सप्लायर सिम्युलेटेड हैं, यहाँ कुछ सेव नहीं होता।'
          : 'Your workspace, no login — the same flow as signed in. Suppliers are simulated, nothing here is saved.'}
      </p>

      {/* 01 — first, VyapaarSetu learns the business */}
      <StepCard n={1} title={hi ? 'पहले, आपका व्यापार' : 'First, your business'}>
        <label className="block text-[17px] font-medium" htmlFor="story">
          {hi ? 'अपना नाम और व्यापार अपने शब्दों में बताइए — लिखकर या बोलकर।' : 'Tell us your name and your business, in your own words — typed or spoken.'}
        </label>
        <input
          value={ownerName} onChange={(e) => { setOwnerName(e.target.value); if (phase !== 'story') editStory(story) }}
          placeholder={hi ? 'आपका नाम' : 'Your name'} aria-label={hi ? 'आपका नाम' : 'Your name'}
          className="mt-4 w-full rounded-full border border-[#191815]/25 bg-white px-6 py-4 text-[19px] outline-none focus:border-[#fa4e23]"
        />
        <textarea
          id="story" value={story} onChange={(e) => editStory(e.target.value)} rows={3}
          placeholder={hi ? 'उदाहरण: मैं अचार बनाती हूँ। मुझे 1,000 काँच के जार चाहिए, ₹15 से नीचे…' : 'Example: I make pickles. I need 1,000 glass jars, under ₹15 each…'}
          className="mt-4 w-full rounded-[24px] border border-[#191815]/25 bg-white p-6 text-[19px] leading-relaxed tracking-[-0.02em] outline-none focus:border-[#fa4e23]"
        />
        <div className="mt-5">
          <TinyAsrVoice lang={lang} onTranscript={editStory}
            onFallback={() => setVoiceNote(hi ? 'ब्राउज़र आवाज़ जज डेमो में नहीं चलती — लिखकर बताइए।' : 'Browser voice is not used in the read-only judge demo — typing works.')} />
          {voiceNote && <p className="mt-2 !text-[14px] text-stone-500">{voiceNote}</p>}
        </div>
        {phase === 'story' && (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button type="button" disabled={!ownerName.trim() || !story.trim()} className="btn black disabled:opacity-35" onClick={understand}>{t.understand}</button>
            <button type="button" className="font-semibold underline underline-offset-4 hover:text-[#fa4e23]"
              onClick={() => { setOwnerName('Sunita'); setStory(STORY[lang]) }}>
              {hi ? 'उदाहरण से भरिए (सुनीता)' : 'Fill the example (Sunita)'}
            </button>
          </div>
        )}
        {phase !== 'story' && (
          <div className="quote mt-10 !max-w-none rotate-[-1deg]">
            <strong>{t.understood}</strong>
            <dl className="mt-3">
              {proposals.map((p: any) => (
                <div key={p.field} className="flex justify-between gap-6 border-b border-black/[0.06] py-2.5 last:border-0">
                  <dt className="text-stone-500">{p.label}</dt>
                  <dd className="text-right font-semibold">{p.displayValue}</dd>
                </div>
              ))}
            </dl>
            {!confirmed ? (
              <>
                <p className="mt-4 !text-[15px] text-stone-500">
                  {hi ? `टीम तभी काम करेगी जब ${ownerName} यह जानकारी पक्की करेंगे।` : `The team works only after ${ownerName} confirms this knowledge.`}
                </p>
                <div className="mt-4 flex gap-3">
                  <button className="btn black flex-1" onClick={confirm}><Check size={17} /> {t.confirm}</button>
                  <button className="btn outlineBtn" onClick={() => setPhase('story')}><X size={17} /> {t.edit}</button>
                </div>
              </>
            ) : (
              <p className="mt-4 flex items-center gap-2 font-semibold text-[#cd3912]">
                <Check size={17} /> {t.saved}
                <span className="font-normal text-stone-500">
                  {hi ? 'अब हर एजेंट इसी जानकारी से काम करेगा।' : 'Every agent now works from this knowledge.'}
                </span>
              </p>
            )}
          </div>
        )}
      </StepCard>

      {/* 02 — then the agents work, from that knowledge */}
      <StepCard n={2} title={t.step2} dark lang={lang} agentStatuses={agentStatuses}>
        {!confirmed && (
          <p className="!text-[19px] !text-[#c9c6bf]">
            {hi ? 'पहले अपनी जानकारी पक्की कीजिए — फिर टीम हर दाम जाँचेगी।' : 'Confirm your knowledge first — then the team checks every price.'}
          </p>
        )}
        {phase === 'confirmed' && (
          <>
            <p className="!text-[19px] !text-[#c9c6bf]">
              {hi
                ? `टीम को पता है: ${k.quantity.toLocaleString('en-IN')} × ${k.item}, ${rupees(k.ceilingPaise)} से नीचे, डिलीवरी और टैक्स मिलाकर।`
                : `The team knows: ${k.quantity.toLocaleString('en-IN')} × ${k.item}, under ${rupees(k.ceilingPaise)}, delivery and tax included.`}
            </p>
            <button className="btn orange mt-6" onClick={run}>{t.run}</button>
          </>
        )}
        {(phase === 'running' || worked) && (
          <>
            <ol className="grid gap-x-10 md:grid-cols-2">
              {data.trace.slice(0, phase === 'running' ? revealed : data.trace.length).map((s: any) => (
                <li key={s.agent} className="flex items-center gap-5 border-t border-[#ffffff35] py-4 animate-[rise_0.5s_both]">
                  <span className="w-14 shrink-0"><Mascot index={TEAM.findIndex((a) => a.name === s.agent)} /></span>
                  <span>
                    <span className="text-[19px] font-semibold tracking-[-0.035em]">{s.agent}</span>
                    <span className="ml-3 text-[13px] uppercase tracking-wide text-[#fa4e23]">
                      {phase === 'running' && revealed === data.trace.indexOf(s) + 1 ? (hi ? 'काम कर रहा है…' : 'working…') : (hi ? 'हो गया' : 'done')}
                    </span>
                    <span className="block text-[15px] leading-snug text-[#c9c6bf]">{s.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
            {phase === 'running' && revealed < data.trace.length && (
              <p className="mt-4 !text-[15px] !text-[#c9c6bf]">{t.running}</p>
            )}
          </>
        )}
        {worked && (
          <div className="mt-10 animate-[rise_0.6s_both]">
            <Quotes lang={lang} quotes={quotes} pool={pool} />
            <Decision lang={lang} savingPaise={savingPaise} totalPaise={totalPaise} unitPaise={best.landedPaise}
              summary={hi ? summaryHi : summaryEn}
              onListen={listen}>
              {phase === 'decision' ? (
                <p className="mt-5 font-semibold">{hi ? `${ownerName}, आपकी हाँ नीचे डैशबोर्ड में चाहिए।` : `${ownerName}, your yes is needed in your dashboard below.`}</p>
              ) : phase === 'approved' ? (
                <div className="mt-6 border-t border-dashed border-[#888] pt-6">
                  <div className="flex items-center gap-2 font-bold">
                    <Check size={18} className="text-[#cd3912]" /> {t.poDone} · VS-PO-DEMO-1000
                  </div>
                  <p className="mt-2 !text-[15px]">{k.quantity.toLocaleString('en-IN')} × {k.item} · {best.supplier} · {whole(totalPaise)}</p>
                  <p className="!text-sm">{t.poNote}</p>
                </div>
              ) : (
                <p className="mt-5 font-semibold">{t.rejected}</p>
              )}
            </Decision>
          </div>
        )}
      </StepCard>

      {/* 03 — the exact main dashboard, no sign-in */}
      <section className="border-t border-[#191815]/20 pt-[clamp(56px,7vw,104px)] text-left">
        <small>03 · VyapaarSetu</small>
        <h2 className="!mb-3 mt-5 !text-[clamp(40px,4.6vw,72px)]">
          {ownerName.trim() ? (hi ? `${ownerName}, आपका डैशबोर्ड` : `${ownerName}, your dashboard`) : (hi ? 'आपका डैशबोर्ड' : 'Your dashboard')}
        </h2>
        <p className="!text-[17px] text-stone-500">
          {hi
            ? 'यही असली डैशबोर्ड है जो साइन-इन के बाद मिलता है — यहाँ बस लॉगिन नहीं है, और कुछ सेव नहीं होता।'
            : 'This is the exact dashboard from the signed-in product — here there is simply no sign-in, and nothing is saved.'}
        </p>
      </section>
      {confirmed ? (
        <div className="-mx-[5.5%] mt-4">
          <Board
            key={`${ownerName}-${k.quantity}-${k.ceilingPaise}-${worked ? 'worked' : 'ready'}`}
            name={ownerName.trim() || 'Judge'}
            sample
            judgeMode
            talkHref="#top"
            onDecide={(status) => decide(status === 'Approved')}
            initial={worked ? [{ id: 'judge-deal', product: k.item, paise: k.ceilingPaise, quantity: k.quantity, status: 'Review' }] : []}
          />
        </div>
      ) : (
        <p className="mt-8 text-[20px] font-medium">
          {hi ? 'नाम और व्यापार पक्का कीजिए — आपका डैशबोर्ड यहीं खुलेगा।' : 'Confirm your name and business — your dashboard opens right here.'}
        </p>
      )}

      {/* Further things, progressive and quiet */}
      <div className="mx-auto mt-4 grid max-w-[1240px] gap-x-[8%] lg:grid-cols-2">
        <details className="group border-t border-[#191815]/15" open={worked}>
          <summary className="!justify-start gap-3 !py-5 !text-[18px] font-semibold hover:text-[#fa4e23]">
            {hi ? 'टीम ने क्या देखा' : 'What the team saw'} <span className="transition group-open:rotate-90">›</span>
          </summary>
          {worked ? (
            <div className="pb-6">
              <p className="!text-[15px] text-stone-500">
                {hi ? 'Sourcing ने सप्लायर लिस्टिंग पढ़ीं (सिम्युलेटेड), Guard ने कुल दाम जाँचा:' : 'Sourcing read the supplier listings (simulated), Guard checked the true total:'}
              </p>
              {quotes.map((q: any) => (
                <div key={q.supplier} className="flex flex-wrap justify-between gap-3 border-b border-black/[0.06] py-3 last:border-0">
                  <span className="font-semibold">{q.supplier}</span>
                  <span className="text-[15px] text-stone-500">
                    {q.claimedLandedPaise && q.claimedLandedPaise !== q.landedPaise
                      ? `${t.claimed} ${rupees(q.claimedLandedPaise)} → ${rupees(q.landedPaise)}`
                      : rupees(q.landedPaise)}
                    {q.blocked && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#fa4e23] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                        <ShieldCheck size={12} /> {t.blocked}
                      </span>
                    )}
                  </span>
                </div>
              ))}
              <p className="!text-[14px] text-stone-500">{hi ? 'कोई असली सप्लायर संपर्क नहीं किया गया।' : 'No real supplier was contacted.'}</p>
            </div>
          ) : (
            <p className="pb-6 !text-[15px] text-stone-500">{hi ? 'टीम के काम के बाद यहाँ सबूत दिखेगा।' : 'Proof appears here after the team works.'}</p>
          )}
        </details>

        <details className="group border-t border-[#191815]/15">
          <summary className="!justify-start gap-3 !py-5 !text-[18px] font-semibold hover:text-[#fa4e23]">
            {t.reminder} · {hi ? 'बढ़त' : 'Growth'} <span className="transition group-open:rotate-90">›</span>
          </summary>
          <div className="pb-6">
            {data.reminders?.[0] && <p className="!text-[16px]">{hi ? data.reminders[0].titleHi : data.reminders[0].titleEn}</p>}
            <p className="mt-2 !text-[15px] text-stone-500">
              {hi ? 'बचत, समय पर हाँ और Guard की रोक — बढ़त का हिसाब इन्हीं से बनता है। यह उदाहरण सिम्युलेटेड है।' : 'Savings, on-time approvals and Guard blocks build the growth record. This example is simulated.'}
            </p>
          </div>
        </details>

        <details className="group border-t border-[#191815]/15">
          <summary className="!justify-start gap-3 !py-5 !text-[18px] font-semibold hover:text-[#fa4e23]">
            {t.draft} <span className="transition group-open:rotate-90">›</span>
          </summary>
          <div className="pb-6">
            <p className="!text-[15px] text-stone-500">{t.draftNote}</p>
            <p className="mt-3 whitespace-pre-wrap rounded-[18px] bg-white p-5 text-[15px] leading-relaxed">{data.draftPreview.bodyText}</p>
            <button type="button" className="btn outlineBtn mt-4 !h-11 !text-[15px]"
              onClick={async () => { await navigator.clipboard.writeText(data.draftPreview.bodyText).catch(() => {}); setCopied(true) }}>
              <Copy size={15} /> {copied ? t.copied : t.copy}
            </button>
          </div>
        </details>

        <details className="group border-t border-[#191815]/15">
          <summary className="!justify-start gap-3 !py-5 !text-[18px] font-semibold hover:text-[#fa4e23]">
            {t.audit} <span className="transition group-open:rotate-90">›</span>
          </summary>
          <div className="pb-6">
            <p className="!text-[15px] text-stone-500">
              {t.auditNote} {hi ? 'जज टूर में यह रिकॉर्ड सिर्फ़ इस पेज पर है, सेव नहीं होता।' : 'In this tour the record lives on this page only, never saved.'}
            </p>
            {audit.length ? audit.map((e, i) => (
              <div key={i} className="flex flex-wrap justify-between gap-3 border-b border-black/[0.06] py-2.5 text-[15px] last:border-0">
                <span className="font-medium">{e.label}</span>
                <span className="text-stone-400">{e.at}</span>
              </div>
            )) : (
              <p className="mt-2 !text-[15px] text-stone-500">{hi ? 'पहला कदम उठाइए, रिकॉर्ड यहाँ बनेगा।' : 'Take the first step and the record builds here.'}</p>
            )}
          </div>
        </details>
      </div>
    </Shell>
  )
}
