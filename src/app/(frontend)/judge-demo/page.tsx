'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Copy, ShieldCheck } from 'lucide-react'
import { COPY, Decision, Loading, Quotes, Shell, TEAM, whole, rupees, type Lang } from '../agent-ui'
import Mascot from '../Mascot'
import TinyAsrVoice from '../tinyasr-voice'
import Workspace from '../Workspace'
import { deriveIntents } from '@/lib/intents'
import { bridgeMatches, SEEDED_MATCHES_NOTE } from '@/lib/bridge-matches'
import { EMPTY_KNOWLEDGE, ROLE_FOCUS, ROLES, inferRole, isProcurementRole, missingEssentials, missingKnowledge, parseJudgeStory, seededQuotesFor, type JudgeKnowledge } from '@/lib/judge-knowledge'

const STEPS = ['Language & name', 'Your role', 'Your aim', 'Your story', 'Location & clarify', 'Your focus', 'Confirm', 'Team at work', 'Dashboard']
const AIMS = ['Save on buying', 'Sell more', 'Never run out of stock', 'Save time', 'Grow with records']

export default function JudgeDemo() {
  const [lang, setLang] = useState<Lang>('en')
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState<1 | -1>(1)
  const [ownerName, setOwnerName] = useState('')
  const [story, setStory] = useState('')
  const [k, setK] = useState<JudgeKnowledge>({ ...EMPTY_KNOWLEDGE })
  const [missing, setMissing] = useState<string[]>([])
  const [revealed, setRevealed] = useState(0)
  const [worked, setWorked] = useState(false)
  const [decided, setDecided] = useState<'approved' | 'declined' | null>(null)
  const [copied, setCopied] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')
  const [exampleFilled, setExampleFilled] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const t = COPY[lang]
  const hi = lang === 'hi'

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [step])

  const set = (patch: Partial<JudgeKnowledge>) => { setK((p) => ({ ...p, ...patch })); setMissing([]) }
  const canNext = [
    ownerName.trim().length > 0,
    k.businessType.trim().length > 0,
    k.aim.trim().length > 0,
    story.trim().length > 0 || k.business.trim().length > 0,
    missingEssentials(k).length === 0,
    k.focus.trim().length > 0,
    missingKnowledge(k, ownerName).length === 0,
    worked,
    true,
  ][step]

  function next() {
    if (step === 3) {
      const parsed = parseJudgeStory(story)
      setK((p) => ({
        ...p,
        business: p.business.trim() || parsed.business,
        item: p.item.trim() || parsed.item,
        quantity: p.quantity ?? parsed.quantity,
        ceilingPaise: p.ceilingPaise ?? parsed.ceilingPaise,
        location: p.location.trim() || parsed.location,
        language: p.language || parsed.language,
        businessType: p.businessType || inferRole(story),
      }))
    }
    if (step === 6) {
      const m = missingKnowledge(k, ownerName)
      setMissing(m)
      if (m.length) return
    }
    setDir(1); setStep((s) => Math.min(STEPS.length - 1, s + 1))
  }
  function fillExample() {
    setOwnerName('Meera')
    setStory(hi ? 'मेरी सिलाई की दुकान है। मुझे 500 मीटर कॉटन कपड़ा चाहिए, डिलीवरी और टैक्स मिलाकर ₹120 प्रति मीटर से नीचे।' : 'I run a tailoring shop. I need 500 metres of cotton fabric, under ₹120 a metre including delivery and tax.')
    setK({ ...EMPTY_KNOWLEDGE, business: 'Tailoring shop', businessType: 'Manufacturer', focus: 'Cheaper raw material', aim: 'Save on buying', products: 'Stitched clothes', customers: 'Local families', item: 'cotton fabric', quantity: 500, ceilingPaise: 12000, location: 'Indore', language: lang })
    setExampleFilled(true)
    setMissing([])
  }
  function run() {
    setRevealed(0); setWorked(false)
    TEAM.forEach((_, i) => timers.current.push(setTimeout(() => {
      setRevealed(i + 1)
      if (i === TEAM.length - 1) timers.current.push(setTimeout(() => setWorked(true), 500))
    }, 650 * (i + 1))))
  }
  function listen(summary: string) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(summary)
    u.lang = hi ? 'hi-IN' : 'en-IN'; u.rate = 0.94
    window.speechSynthesis.speak(u)
  }

  const procurement = isProcurementRole(k.businessType)
  const quantity = k.quantity ?? 0
  const ceiling = k.ceilingPaise ?? 0
  const quotes = procurement ? seededQuotesFor(k.item, ceiling) : []
  const best = [...quotes].filter((q) => !q.blocked).sort((a, b) => a.landedPaise - b.landedPaise)[0] ?? null
  const totalPaise = best ? best.landedPaise * quantity : 0
  const savingPaise = best ? Math.max(0, (ceiling - best.landedPaise) * quantity) : 0
  const canonicalJars = /\bjars?\b|जार/i.test(k.item)
  const pool = canonicalJars && best ? { founderCount: 5, totalUnits: quantity * 5 } : undefined
  const trap = quotes.find((q) => q.blocked) || null
  const summary = !best
    ? (hi ? `${ownerName}, इस व्यापार के लिए अभी कोई seeded या live दाम नहीं है। टीम कोई साथी या दाम नहीं बनाएगी।` : `${ownerName}, no seeded or live quote exists for this yet. The team will not invent partners or prices; Echo keeps looking and Pico can draft outreach for your yes.`)
    : hi
      ? `${ownerName}, ${trap ? `Aster ने ${rupees(trap.landedPaise)} वाला दाम आपकी ${rupees(ceiling)} सीमा से ऊपर होने पर रोका। ` : ''}${canonicalJars ? 'Pool के साथ ' : ''}${best.supplier} से ${rupees(best.landedPaise)} प्रति इकाई मिलेगा। कुल ${whole(totalPaise)}, बचत ${whole(savingPaise)}।`
      : `${ownerName}, ${trap ? `Aster stopped ${trap.supplier} at ${rupees(trap.landedPaise)}, above your ${rupees(ceiling)} limit. ` : ''}${canonicalJars ? 'With the pool, ' : ''}${best.supplier} gives ${rupees(best.landedPaise)} each. Total ${whole(totalPaise)}, you save ${whole(savingPaise)}.`
  const roleTrace = (agent: string) => ({
    Kito: `${k.focus} for ${ownerName} in ${k.location}. Gets the work done, asks only for your yes.`,
    Echo: k.businessType === 'Marketplace' ? `Maps ${k.category} buyers and suppliers — the people you do not have yet. No one contacted without your yes.` : `Finds people and opportunities: where ${k.customers || 'your customers'} already look for ${k.products || k.category}.`,
    Pico: k.businessType === 'Marketplace' ? `Drafts outreach around your fee model: ${k.feeModel}, then follows up. Draft only.` : `Drafts messages for ${k.item} and follows up politely. Nothing sent without approval.`,
    Moss: k.businessType === 'Marketplace' ? 'Forms the first buyer pool before any supplier is approached.' : 'Groups repeat demand so small orders carry more weight.',
    Aster: k.businessType === 'Seller' ? `Protects your ${k.margin} target margin — no discount below it without your yes.` : 'Blocks hidden fees and claims that are not proven.',
    Tally: `Explains prices and options simply, keeps records, and checks your aim — ${k.aim.toLowerCase()} — against what you told us.`,
  } as Record<string, string>)[agent] || ''
  const traceDetail = (agent: string) => !procurement ? roleTrace(agent) : ({
    Kito: `${quantity.toLocaleString('en-IN')} × ${k.item}, ceiling ${rupees(ceiling)}, ${k.location} — confirmed by ${ownerName}.`,
    Echo: quotes.length ? `${quotes.length} stated seeded simulated offer${quotes.length > 1 ? 's' : ''} for ${k.item}. No real supplier contacted.` : `No seeded or live quote for ${k.item} yet. Nothing invented.`,
    Pico: `Counter draft from your ${rupees(ceiling)} ceiling only. Nothing sent without your approval.`,
    Moss: canonicalJars ? `5 founders, ${(quantity * 5).toLocaleString('en-IN')} units pooled anonymously (simulated canonical example).` : 'Connects compatible supply and demand when both sides join. No pool invented.',
    Aster: trap ? `${trap.supplier} ${rupees(trap.landedPaise)} blocked above your ${rupees(ceiling)} ceiling.` : 'No hidden-charge quote to block.',
    Tally: best ? `Best safe seeded price ${rupees(best.landedPaise)} from ${best.supplier}; saving ${whole(savingPaise)}.` : 'No price, total or saving claimed without a stated quote.',
  } as Record<string, string>)[agent] || ''

  const inputCls = 'mt-2 w-full rounded-full border border-[#191815]/25 bg-white px-6 py-4 text-[19px] font-semibold text-[#191815] outline-none placeholder:font-normal placeholder:text-stone-400 focus:border-[#fa4e23]'
  const labelCls = 'block text-[15px] font-semibold text-stone-500'
  const chip = (active: boolean) => `rounded-full border px-5 py-3 text-[17px] font-semibold transition ${active ? 'border-[#191815] bg-[#191815] text-[#f9f6f1]' : 'border-[#191815]/25 bg-white hover:border-[#fa4e23]'}`

  const onDashboard = step === STEPS.length - 1
  return (
    <Shell lang={lang} setLang={setLang} bare={onDashboard} right={<a href="/login" className="hidden text-[15px] font-medium text-[#56544f] hover:text-[#fa4e23] sm:block">{t.signIn}</a>}>
      <section className={onDashboard ? 'flex flex-col text-left' : 'mx-auto flex min-h-[calc(100dvh-180px)] max-w-[980px] flex-col py-8 text-left'}>
        {!onDashboard && (
        <div aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
          <div className="flex justify-between text-[13px] font-bold uppercase tracking-[0.14em] text-stone-500">
            <span>{step < 7 ? (hi ? `ऑनबोर्डिंग कदम ${step + 1} / 7` : `Onboarding step ${step + 1} of 7`) : STEPS[step]}</span>
            <button type="button" className="font-semibold text-[#cd3912]" onClick={() => { setStep(0); setExampleFilled(false); setStory(''); setDecided(null) }}>Start over</button>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#191815]/10">
            <div className="h-full rounded-full bg-[#fa4e23] transition-all duration-[250ms]" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
          <div className="mt-3 flex gap-2" aria-hidden="true">
            {STEPS.map((label, i) => (
              <span key={label} className={`h-2 rounded-full transition-all duration-[250ms] ${i === step ? 'w-7 bg-[#fa4e23]' : i < step ? 'w-2 bg-[#191815]' : 'w-2 bg-[#191815]/20'}`} />
            ))}
          </div>
        </div>
        )}

        <div key={step} className={onDashboard ? 'flex flex-col' : 'flex flex-1 flex-col justify-center py-10'} style={{ animation: `${dir === 1 ? 'vs-slide-left' : 'vs-slide-right'} 250ms ease-out both` }}>
          {step === 0 && (
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <small>{t.simulated}</small>
                <h1 className="mt-5 !text-[clamp(44px,6vw,84px)]">{hi ? 'नमस्ते।' : 'Welcome.'}<br /><em>{hi ? 'पहले आपका नाम।' : 'First, your name.'}</em></h1>
                <p className="mt-5 max-w-[26em] !text-[19px] text-stone-500">{hi ? 'यही असली ऑनबोर्डिंग है, बस लॉगिन नहीं। एक सवाल एक स्क्रीन पर।' : 'VyapaarSetu means Business Bridge: we sit between both sides, connecting supply with demand and helping you find potential customers and suppliers. Your personal agent does almost all the business work, and nothing moves without your yes.'}</p>
                <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Language">
                  {[['en','English'],['hi','हिन्दी'],['mr','मराठी'],['gu','ગુજરાતી'],['ta','தமிழ்'],['te','తెలుగు'],['bn','বাংলা']].map(([code,label]) => (
                    <button key={code} type="button" className={chip(k.language === code)} onClick={() => { set({ language: code }); if (code === 'hi' || code === 'en') setLang(code as Lang) }}>{label}</button>
                  ))}
                </div>
                <input autoFocus value={ownerName} onChange={(e) => { setOwnerName(e.target.value); setExampleFilled(false) }} placeholder={hi ? 'आपका नाम' : 'Your name'} aria-label="Your name" className={inputCls} />
                {exampleFilled
                  ? <p className="mt-5 rounded-[14px] bg-[#fa4e23]/10 px-4 py-3 text-[15px] font-semibold text-[#cd3912]">Example filled (Meera, tailor). Edit anything, or clear the name and use your own.</p>
                  : <button type="button" onClick={fillExample} className="mt-5 block text-left"><span className="font-semibold text-[#cd3912] hover:text-[#fa4e23]">Try an example instead</span><span className="block text-[14px] text-stone-500">Fills every answer with Meera the tailor. Your name stays yours until you tap this.</span></button>}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {TEAM.map((a, i) => (
                  <div key={a.name} className="text-center">
                    <div className="mx-auto max-w-[120px]"><Mascot index={a.mascot} /></div>
                    <p className="mt-1 font-semibold">{a.name}</p>
                    <p className="!text-[13px] text-stone-500">{hi ? a.hi : a.en}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="!text-[clamp(38px,5vw,68px)]">{ownerName}, {hi ? 'आपकी भूमिका क्या है?' : 'what is your role?'}</h2>
              <div className="mt-8 flex flex-wrap gap-3">
                {ROLES.map((x) => <button key={x} type="button" className={chip(k.businessType === x)} onClick={() => set({ businessType: x })}>{x}</button>)}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="!text-[clamp(38px,5vw,68px)]">{hi ? 'आपका सबसे बड़ा लक्ष्य?' : 'What is your biggest aim?'}</h2>
              <p className="mt-4 !text-[18px] text-stone-500">{hi ? 'टीम इसी लक्ष्य से काम करेगी।' : 'Your team will work towards this first.'}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {AIMS.map((x) => <button key={x} type="button" className={chip(k.aim === x)} onClick={() => set({ aim: x })}>{x}</button>)}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="!text-[clamp(38px,5vw,68px)]">{hi ? 'अपने व्यापार के बारे में थोड़ा बताइए।' : 'Tell us briefly about your business.'}</h2>
              <p className="mt-4 !text-[18px] text-stone-500">{hi ? 'लिखकर या बोलकर। जो साफ़ समझ आएगा वही भरेंगे, अंदाज़ा नहीं।' : 'Typed or spoken. Only what is clear gets filled in — no guessing.'}</p>
              <textarea autoFocus value={story} onChange={(e) => setStory(e.target.value)} rows={3}
                placeholder={hi ? 'उदाहरण: मेरी सिलाई की दुकान है…' : 'Example: I run a tailoring shop. I need 500 metres of cotton fabric…'}
                className="mt-6 w-full rounded-[24px] border border-[#191815]/25 bg-white p-6 text-[19px] font-semibold leading-relaxed text-[#191815] outline-none placeholder:font-normal placeholder:text-stone-400 focus:border-[#fa4e23]" />
              <div className="mt-5">
                <TinyAsrVoice lang={lang} onTranscript={setStory} onFallback={() => setVoiceNote(hi ? 'ब्राउज़र आवाज़ यहाँ नहीं चलती — लिखकर बताइए।' : 'Browser voice is not used here — typing works.')} />
                {voiceNote && <p className="mt-2 !text-[14px] text-stone-500">{voiceNote}</p>}
              </div>
              {(parseJudgeStory(story).quantity !== null || parseJudgeStory(story).ceilingPaise !== null || k.quantity !== null || k.ceilingPaise !== null) && (
                <div className="mt-6 rounded-[20px] bg-white p-5 ring-1 ring-[#191815]/10">
                  <p className="font-semibold">Check the numbers we heard</p>
                  <p className="mt-1 !text-[14px] text-stone-500">Edit either chip before continuing. Nothing is saved until you confirm.</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <label className="flex items-center gap-2 rounded-full bg-[#f3efe6] px-4 py-2 font-semibold">Quantity
                      <input aria-label="Confirm quantity" type="number" min={0} value={k.quantity ?? parseJudgeStory(story).quantity ?? ''} onChange={(e) => set({ quantity: e.target.value ? Math.max(0, parseInt(e.target.value, 10) || 0) : 0 })} className="w-24 bg-transparent text-right outline-none" />
                    </label>
                    <label className="flex items-center gap-2 rounded-full bg-[#f3efe6] px-4 py-2 font-semibold">Max ₹ each
                      <input aria-label="Confirm maximum price per unit" type="number" min={0} step="0.01" value={k.ceilingPaise !== null ? (k.ceilingPaise / 100) : parseJudgeStory(story).ceilingPaise ? (parseJudgeStory(story).ceilingPaise as number) / 100 : ''} onChange={(e) => set({ ceilingPaise: e.target.value ? Math.max(0, Math.round(parseFloat(e.target.value) * 100) || 0) : 0 })} className="w-24 bg-transparent text-right outline-none" />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="!text-[clamp(34px,4.4vw,58px)]">{hi ? 'अब कुछ ज़रूरी जानकारी।' : 'Now the essentials.'}</h2>
              <p className="mt-3 !text-[17px] text-stone-500">For a {k.businessType || 'business'} — only what your team actually needs. <span className="font-semibold text-[#191815]">Bold text is your answer;</span> light grey is just a hint, not filled in.</p>
              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                {k.businessType === 'Marketplace' ? (
                  <>
                    <label className={labelCls}>Marketplace category *<input value={k.category} onChange={(e) => set({ category: e.target.value })} placeholder="e.g. Packaging and raw materials" className={inputCls} /></label>
                    <label className={labelCls}>Fee model *<input value={k.feeModel} onChange={(e) => set({ feeModel: e.target.value })} placeholder="e.g. 2% take rate, or listing fee" className={inputCls} /></label>
                    <label className={labelCls}>Buyers / sellers you serve *<input value={k.customers} onChange={(e) => set({ customers: e.target.value })} placeholder="e.g. Shops and makers" className={inputCls} /></label>
                  </>
                ) : k.businessType === 'Seller' ? (
                  <>
                    <label className={labelCls}>Products you sell *<input value={k.products} onChange={(e) => set({ products: e.target.value })} placeholder="e.g. Sarees" className={inputCls} /></label>
                    <label className={labelCls}>Your customers *<input value={k.customers} onChange={(e) => set({ customers: e.target.value })} placeholder="e.g. Local families" className={inputCls} /></label>
                    <label className={labelCls}>Target margin *<input value={k.margin} onChange={(e) => set({ margin: e.target.value })} placeholder="e.g. 25% on every sale" className={inputCls} /></label>
                    <label className={labelCls}>Current need (optional)<input value={k.item} onChange={(e) => set({ item: e.target.value })} placeholder="e.g. More repeat customers" className={inputCls} /></label>
                  </>
                ) : isProcurementRole(k.businessType) ? (
                  <>
                    <label className={labelCls}>Products you sell (optional)<input value={k.products} onChange={(e) => set({ products: e.target.value })} placeholder="e.g. Stitched clothes" className={inputCls} /></label>
                    <label className={labelCls}>Your customers (optional)<input value={k.customers} onChange={(e) => set({ customers: e.target.value })} placeholder="e.g. Local families" className={inputCls} /></label>
                    <label className={labelCls}>Item needed with unit *<input value={k.item} onChange={(e) => set({ item: e.target.value })} placeholder="e.g. Cotton fabric" className={inputCls} /></label>
                    <div className="grid grid-cols-2 gap-4">
                      <label className={labelCls}>Quantity number *<input type="number" min={1} value={k.quantity ?? ''} onChange={(e) => { const v = parseInt(e.target.value, 10); set({ quantity: e.target.value && v > 0 ? v : null }) }} placeholder="e.g. 500" aria-label="Quantity number" className={inputCls} /></label>
                      <label className={labelCls}>Max ₹ / unit *<input type="number" min={0} step="0.01" value={k.ceilingPaise ? k.ceilingPaise / 100 : ''} onChange={(e) => { const v = Math.round(parseFloat(e.target.value) * 100); set({ ceilingPaise: e.target.value && v > 0 ? v : null }) }} placeholder="e.g. 120" className={inputCls} /></label>
                    </div>
                  </>
                ) : (
                  <>
                    <label className={labelCls}>Service you offer *<input value={k.products} onChange={(e) => set({ products: e.target.value })} placeholder="e.g. AI agents for small business" className={inputCls} /></label>
                    <label className={labelCls}>Your customers *<input value={k.customers} onChange={(e) => set({ customers: e.target.value })} placeholder="e.g. Small business owners" className={inputCls} /></label>
                    <label className={labelCls}>Current need / goal *<input value={k.item} onChange={(e) => set({ item: e.target.value })} placeholder="e.g. More customers" className={inputCls} /></label>
                    <label className={labelCls}>Goal target (optional)<input value={k.goalTarget} onChange={(e) => set({ goalTarget: e.target.value })} placeholder="e.g. 20 new clients this quarter" className={inputCls} /></label>
                  </>
                )}
                <label className={labelCls}>Location *<input value={k.location} onChange={(e) => set({ location: e.target.value })} placeholder="e.g. Bhopal" className={inputCls} /></label>
                <label className={labelCls}>Language
                  <select value={k.language} onChange={(e) => set({ language: e.target.value })} className={inputCls}>
                    <option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option><option value="gu">ગુજરાતી</option>
                    <option value="ta">தமிழ்</option><option value="te">తెలుగు</option><option value="bn">বাংলা</option>
                  </select>
                </label>
              </div>
              {missingEssentials(k).length > 0 && (
                <p className="mt-6 rounded-[14px] bg-[#fa4e23]/10 px-4 py-3 font-semibold text-[#cd3912]">To continue, fill: {missingEssentials(k).join(', ')}. Nothing else is needed for a {k.businessType || 'business'}.</p>
              )}
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="!text-[clamp(38px,5vw,68px)]">{hi ? 'टीम सबसे पहले किस पर ध्यान दे?' : `As a ${k.businessType || 'business'}, what should the team focus on first?`}</h2>
              <p className="mt-4 !text-[18px] text-stone-500">Role-specific focus. Pick one, or write your own below.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {(ROLE_FOCUS[k.businessType] || []).map((x) => <button key={x} type="button" className={chip(k.focus === x)} onClick={() => set({ focus: x })}>{x}</button>)}
              </div>
              <input value={k.focus} onChange={(e) => set({ focus: e.target.value })} placeholder="Your focus, in your words" className={inputCls} />
            </div>
          )}

          {step === 6 && (
            <div>
              <h2 className="!text-[clamp(38px,5vw,68px)]">{hi ? 'यह जानकारी सही है?' : 'Is this knowledge right?'}</h2>
              <dl className="mt-8">
                {[
                  ['Owner', ownerName], ['Role', k.businessType], ['Aim', k.aim], ['Focus', k.focus], ['Business', k.business],
                  ...(k.businessType === 'Marketplace'
                    ? [['Category', k.category], ['Fee model', k.feeModel], ['Buyers / sellers', k.customers]]
                    : k.businessType === 'Seller'
                      ? [['Products', k.products], ['Customers', k.customers], ['Target margin', k.margin], ['Current need', k.item]]
                      : isProcurementRole(k.businessType)
                        ? [['Products', k.products], ['Customers', k.customers], ['Item needed', k.item], ['Quantity', quantity ? quantity.toLocaleString('en-IN') : ''], ['Maximum price', ceiling ? `${rupees(ceiling)} each, delivery and tax included` : '']]
                        : [['Service', k.products], ['Customers', k.customers], ['Current need / goal', k.item], ['Goal target', k.goalTarget]]),
                  ['Location', k.location], ['Language', k.language],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-8 py-3">
                    <dt className="text-stone-500">{label}</dt>
                    <dd className="text-right font-semibold">{value ? <>{value} <span className="ml-2 rounded-full bg-black/[0.06] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-stone-500">You told us</span></> : <span className="text-[#cd3912]">Not told yet</span>}</dd>
                  </div>
                ))}
              </dl>
              {missing.length > 0 && <p className="mt-5 rounded-[16px] bg-[#fa4e23]/10 px-4 py-3 font-semibold text-[#cd3912]">Still needed: {missing.join(', ')}. Go back and fill it — nothing has been guessed.</p>}
              <p className="mt-5 !text-[16px] text-stone-500">{hi ? `टीम तभी काम करेगी जब ${ownerName} पक्का करेंगे।` : `The team works only after ${ownerName} confirms.`}</p>
            </div>
          )}

          {step === 7 && (
            <div className="rounded-[28px] bg-[#191815] p-[clamp(24px,4vw,48px)] text-[#f9f6f1]">
              <h2 className="!text-[clamp(34px,4.4vw,58px)] !text-[#f9f6f1]">{hi ? 'आपकी टीम काम पर' : 'Your team at work'}</h2>
              <p className="mt-3 !text-[17px] !text-[#c9c6bf]">{procurement ? `${quantity.toLocaleString('en-IN')} × ${k.item}, under ${rupees(ceiling)}, ${k.location}. Seeded simulated quotes only where a listing states a price — not live market prices.` : `${k.focus} · ${k.location}. Your team works from what you confirmed — no invented numbers.`}</p>
              {revealed === 0 && !worked && <button type="button" className="btn orange mt-7" onClick={run}>{t.run}</button>}
              <ol className="mt-7 grid gap-x-10 md:grid-cols-2">
                {TEAM.slice(0, revealed).map((a, i) => (
                  <li key={a.name} className="flex items-center gap-4 border-t border-white/20 py-4 animate-[rise_0.45s_both]">
                    <span className="w-14 shrink-0"><Mascot index={a.mascot} /></span>
                    <span>
                      <span className="text-[19px] font-semibold">{a.name}</span>
                      <span className="ml-3 text-[12px] font-bold uppercase tracking-wide text-[#fa4e23]">{worked || i < revealed - 1 ? 'done' : 'working…'}</span>
                      <span className="block text-[15px] leading-snug text-[#c9c6bf]">{traceDetail(a.name)}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {worked && !procurement && (
                <div className="mt-8 animate-[rise_0.5s_both] rounded-[20px] bg-white/10 p-6">
                  <p className="text-[20px] font-semibold">{ownerName}, here is the first move.</p>
                  <p className="mt-2 !text-[#c9c6bf]">{k.businessType === 'Marketplace' ? `Open ${k.category} with fee model ${k.feeModel}, starting with ${k.customers} in ${k.location}.` : k.businessType === 'Seller' ? `Sell ${k.products} to ${k.customers} protecting ${k.margin} margin.` : `Offer ${k.products} to ${k.customers} in ${k.location}. Goal: ${k.item}${k.goalTarget ? ` — ${k.goalTarget}` : ''}.`} Drafts and follow-ups wait for your yes in the dashboard.</p>
                </div>
              )}
              {worked && procurement && (
                <div className="mt-8 animate-[rise_0.5s_both]">
                  {best ? (<>
                    <Quotes lang={lang} quotes={quotes} pool={pool} />
                    <Decision lang={lang} savingPaise={savingPaise} totalPaise={totalPaise} unitPaise={best.landedPaise} summary={summary} onListen={() => listen(summary)}>
                      <p className="mt-5 font-semibold">{ownerName}, your yes is needed in your dashboard next.</p>
                    </Decision>
                  </>) : (
                    <div className="rounded-[20px] bg-white/10 p-6">
                      <p className="text-[20px] font-semibold">No seeded or live quote yet.</p>
                      <p className="mt-2 !text-[#c9c6bf]">{summary}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 8 && (
            <div>
              {/* Exact workspace dashboard first: same chat-first component as signed-in, no sign-in. */}
              <Workspace key={`${ownerName}-${quantity}-${ceiling}`} name={ownerName.trim() || 'Judge'} sample judgeMode
                onDecide={(status) => setDecided(status === 'Approved' ? 'approved' : 'declined')}
                knowledge={{ business: k.business, role: k.businessType, aim: k.aim, focus: k.focus, customers: k.customers, location: k.location, offer: k.businessType === 'Marketplace' ? k.category : k.products, need: k.item }}
                intents={deriveIntents(k)} matches={bridgeMatches(k, ownerName.trim() || 'You')} matchesNote={SEEDED_MATCHES_NOTE}
                moneyNote={procurement && best ? `Best safe seeded price ${rupees(best.landedPaise)}, total ${whole(totalPaise)}, saving ${whole(savingPaise)}. Simulated example.` : procurement ? 'No seeded or live quote yet, so no price, total or saving is claimed.' : k.businessType === 'Marketplace' ? `Fee model: ${k.feeModel}. No live transactions yet.` : k.businessType === 'Seller' ? `Target margin ${k.margin}, protected by Aster.` : 'No payments move without your yes. Records build as work completes.'}
                initial={procurement && best ? [{ id: 'judge-deal', product: k.item, paise: ceiling, offerPaise: best.landedPaise, quantity, status: 'Review' }] : []} />
              <div id="judge-team" className="mx-auto w-[91%] max-w-[1240px] scroll-mt-6 pb-4 text-left">
              {decided && best && (
                <p className="mt-5 flex items-center gap-2 font-semibold text-[#cd3912]">
                  <Check size={18} /> {decided === 'approved' ? `${t.poDone} · ${quantity.toLocaleString('en-IN')} × ${k.item} · ${best.supplier} · ${whole(totalPaise)}. ${t.poNote}` : t.rejected}
                </p>
              )}
              {procurement && best && (<div className="mt-8 grid gap-x-10 lg:grid-cols-2">
                <details className="border-t border-[#191815]/15" open>
                  <summary className="!justify-start !py-4 !text-[17px] font-semibold">{hi ? 'टीम ने क्या देखा' : 'What the team saw'}</summary>
                  <div className="pb-5">
                    {quotes.map((q: any) => (
                      <div key={q.supplier} className="flex justify-between gap-3 py-2.5">
                        <span className="font-semibold">{q.supplier}</span>
                        <span className="text-[15px] text-stone-500">
                          {q.claimedLandedPaise && q.claimedLandedPaise !== q.landedPaise ? `${t.claimed} ${rupees(q.claimedLandedPaise)} → ${rupees(q.landedPaise)}` : rupees(q.landedPaise)}
                          {q.blocked && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#fa4e23] px-2.5 py-1 text-[11px] font-bold uppercase text-white"><ShieldCheck size={12} /> {t.blocked}</span>}
                        </span>
                      </div>
                    ))}
                    <p className="!text-[14px] text-stone-500">Simulated listings. No real supplier was contacted.</p>
                  </div>
                </details>
                <details className="border-t border-[#191815]/15">
                  <summary className="!justify-start !py-4 !text-[17px] font-semibold">{t.draft} · {t.reminder} · {t.audit}</summary>
                  <div className="pb-5">
                    <p className="!text-[15px] text-stone-500">{t.draftNote} Reminder: check stock of {k.item} (simulated). {t.auditNote} This tour record lives on this page only.</p>
                    <p className="mt-3 rounded-[18px] bg-white p-5 text-[15px]">नमस्ते {best.supplier} [SIMULATED DEMO], मालिक की मंज़ूरी के बाद {quantity.toLocaleString('en-IN')} {k.item} का PO सारांश तैयार है (दर {rupees(best.landedPaise)}/यूनिट)।</p>
                    <button type="button" className="btn outlineBtn mt-4 !h-11 !text-[15px]" onClick={async () => { await navigator.clipboard.writeText(`${best.supplier} [SIMULATED DEMO] ${quantity} x ${k.item} at ${rupees(best.landedPaise)}`).catch(() => {}); setCopied(true) }}>
                      <Copy size={15} /> {copied ? t.copied : t.copy}
                    </button>
                  </div>
                </details>
              </div>)}
              </div>
            </div>
          )}
        </div>

        <div className={onDashboard ? 'mx-auto flex w-[91%] max-w-[1240px] items-center justify-between border-t border-[#191815]/15 py-5' : 'flex items-center justify-between border-t border-[#191815]/15 pt-5'}>
          {step === 0 ? <a href="/" className="btn outlineBtn"><ArrowLeft size={17} /> Back to home</a> : <button type="button" onClick={() => { setDir(-1); setStep((s) => Math.max(0, s - 1)) }}
            className="btn outlineBtn"><ArrowLeft size={17} /> {hi ? 'पीछे' : 'Back'}</button>}
          {step < STEPS.length - 1 ? (
            <button type="button" disabled={!canNext} onClick={next} className="btn black disabled:opacity-35">
              {step === 6 ? (hi ? 'हाँ, सही है' : 'Yes, that is right') : step === 7 ? (hi ? 'डैशबोर्ड खोलिए' : 'Open my dashboard') : (hi ? 'आगे' : 'Next')} <ArrowRight size={17} />
            </button>
          ) : (
            <button type="button" onClick={() => { setDir(-1); setStep(0); setWorked(false); setRevealed(0); setDecided(null) }} className="btn outlineBtn">{hi ? 'फिर से शुरू' : 'Start again'}</button>
          )}
        </div>
      </section>
      <style>{`@keyframes vs-slide-left{from{opacity:0;transform:translateX(36px)}to{opacity:1;transform:translateX(0)}}@keyframes vs-slide-right{from{opacity:0;transform:translateX(-36px)}to{opacity:1;transform:translateX(0)}}@media (prefers-reduced-motion:reduce){*{animation-duration:0.01ms!important;transition-duration:0.01ms!important}}`}</style>
    </Shell>
  )
}
