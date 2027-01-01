'use client'
import { useState, useEffect, useRef } from 'react'
import { ArrowRight, Check, MapPin, ArrowLeft } from 'lucide-react'
import {
  steps,
  choices,
  labels,
  normalize,
  issues,
  brief,
  type Business,
  type Key,
  type Issues,
} from '@/lib/business'
import { Brand } from './Home'
import Mascot from './Mascot'
import { agents } from './agents'
import { request } from './request'
const titles = [
  'Your business',
  'Registered office',
  'Offer and need',
  'Your targets',
  'Review details',
]
const guidance = [
  'I’m Kito. Tell me about your business, whatever it is. I will coordinate your personal agent team.',
  'I’ll check your postal area and GST details. Use your registered office, not a delivery address.',
  'Tell me what you offer, who you serve and what you need. This helps Echo find customers, suppliers and partners.',
  'Use your actual gross margin: revenue minus direct costs, divided by revenue, times 100.',
  'Review your details. You can edit them later from Account.',
]
const examples: Partial<Business> = {
  role: 'Founder',
  site: 'yourcompany.in',
  mobile: '+91',
  gstin: '15-character GSTIN',
  street: 'Unit, building, road and neighbourhood',
  product: 'Garments and tailoring services',
  customer: 'Cafés, shops and local families',
  inputs: 'Cotton fabric, buttons and café customers',
  target: 'Reach 25 more customers by December',
  spend: '50000',
  margin: '28.5',
  goal: '35',
}
type Place = Pick<Business, 'pin' | 'locality' | 'district' | 'state'>
function Places({ select }: { select: (place: Place) => void }) {
  const [term, type] = useState(''),
    [rows, list] = useState<Place[]>([]),
    [active, point] = useState(0),
    [hint, say] = useState('')
  useEffect(() => {
    const c = new AbortController()
    list([])
    point(0)
    say('')
    if (term.trim().length < 3) return
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/workspace?places=' + encodeURIComponent(term), { signal: c.signal })
        if (!r.ok) throw Error()
        const results = await r.json()
        if (!c.signal.aborted) {
          list(results)
          say(results.length ? '' : 'No match. Search by PIN, then type your locality below.')
        }
      } catch {
        if (!c.signal.aborted) say('Directory unavailable. Please retry.')
      }
    }, 180)
    return () => {
      clearTimeout(t)
      c.abort()
    }
  }, [term])
  function choose(p: Place) {
    select(p)
    type('')
    list([])
  }
  return (
    <div className="col-span-full relative">
      <label className="field">
        Find your postal area
        <input
          role="combobox"
          aria-controls="places"
          aria-expanded={!!rows.length}
          aria-activedescendant={rows.length ? 'place' + active : undefined}
          autoComplete="off"
          placeholder="Type a locality, district or six-digit PIN"
          value={term}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (rows[active]) choose(rows[active])
            }
            if (e.key === 'Escape') type('')
            if (rows.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault()
              const n = (active + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length
              point(n)
              document.getElementById('place' + n)?.scrollIntoView({ block: 'nearest' })
            }
          }}
        />
      </label>
      <div
        id="places"
        role="listbox"
        aria-label="Postal areas"
        className="absolute z-10 w-full max-h-48 overflow-auto bg-[var(--surface)] shadow-xl rounded-xl"
      >
        {rows.map((p, i) => (
          <button
            id={'place' + i}
            role="option"
            aria-selected={i === active}
            className="flex w-full items-center gap-3 p-3 text-left hover:bg-black/10 aria-selected:bg-orange-400/20"
            type="button"
            key={i}
            onClick={() => choose(p)}
          >
            <MapPin size={16} />
            <span>
              <b>
                {p.locality} · {p.pin}
              </b>
              <br />
              {p.district}, {p.state}
            </span>
          </button>
        ))}
      </div>
      <div role="status" className="text-xs mt-2">
        {hint || 'Missing locality? Select your PIN above, then enter the locality manually.'}
      </div>
    </div>
  )
}
export default function Onboarding({
  initial,
  name,
  email,
  sample,
  done,
  close,
}: {
  initial?: Business
  name: string
  email: string
  sample: boolean
  done: (b: Business) => void
  close: () => void
}) {
  const [b, set] = useState(initial || normalize({ name, email })),
    [step, go] = useState(0),
    [errors, mark] = useState<Issues>({}),
    [msg, warn] = useState(''),
    [busy, wait] = useState(false),
    [approved, confirm] = useState(false),
    [publishListings, setPublishListings] = useState(false)
  const agent = [2, 4, 0, 5, 2][step],
    heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])
  const visible = (k: Key) => k !== 'gstin' || b.registration === 'Registered'
  function patch(values: Partial<Business>) {
    set({ ...b, ...values })
    confirm(false)
    warn('')
    mark({ ...errors, ...Object.fromEntries(Object.keys(values).map((k) => [k, undefined])) })
  }
  function jump(i: number) {
    go(i)
    warn('')
    mark({})
    confirm(false)
  }
  function reject(e: Issues) {
    mark(e)
    const k = steps.flat().find((k) => e[k])
    if (k) {
      go(steps.findIndex((group) => group.some((key) => key === k)))
      warn(`Please correct ${labels[k].toLowerCase()} before we continue.`)
      requestAnimationFrame(() => document.getElementById(k)?.focus())
    }
  }
  async function next() {
    const details = normalize(b)
    const errs = issues(details)
    const filtered = Object.fromEntries(
      Object.entries(errs).filter(([key]) => step === 4 || steps[step].some((k) => k === key)),
    )
    if (Object.keys(filtered).length) return reject(filtered)
    set(details)
    if (step < 4) {
      jump(step + 1)
      return
    }
    if (!approved) return warn('Please confirm the information is accurate.')
    wait(true)
    try {
      if (!sample) {
        const r = await fetch('/workspace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Workspace': '1' },
          body: JSON.stringify({ action: 'profile', details, confirm: true, publishListings }),
        })
        if (r.status === 401) {
          location.assign('/login')
          return
        }
        const result = await r.json()
        if (result.errors) return reject(result.errors)
        if (!r.ok) throw Error(result.error)
      }
      done(details)
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Could not save. Try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <main className="max-w-[1220px] mx-auto px-5 md:px-10 pb-16">
      <div className="flex items-center justify-between py-7">
        <Brand />
        <button
          className="text-sm font-semibold text-[var(--accent)]"
          onClick={
            initial || sample
              ? close
              : async () => {
                  await request({ action: 'logout' })
                  location.replace('/')
                }
          }
        >
          {initial || sample ? 'Cancel' : 'Sign out'}
        </button>
      </div>
      <div className="grid lg:grid-cols-[.8fr_1.4fr] gap-8 lg:gap-16 items-start">
        <aside className="rounded-[32px] bg-[#153d37] text-[#fff9ed] p-5 lg:p-10 lg:sticky lg:top-6">
          <div className="text-xs tracking-widest uppercase text-[#ffba91]">
            {sample ? 'Preview · not saved' : 'Business profile'} · {step + 1} / 5
          </div>
          <div className="flex gap-1.5 my-4">
            {titles.map((t, i) => (
              <div
                key={t}
                className={
                  'h-1 flex-1 rounded-full ' + (i <= step ? 'bg-[#ff965e]' : 'bg-white/20')
                }
              />
            ))}
          </div>
          <div className="flex lg:block items-center gap-4">
            <div className="w-20 shrink-0 lg:w-48 mx-auto lg:my-10" key={agent}>
              <Mascot index={agent} />
            </div>
            <div aria-live="polite">
              <b className="text-[#ffba91]">{agents[agent][0]}</b>
              <div className="lg:text-xl leading-snug mt-1">{msg || guidance[step]}</div>
            </div>
          </div>
        </aside>
        <form
          noValidate
          className="min-w-0 lg:py-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (!busy) next()
          }}
        >
          <h1
            ref={heading}
            tabIndex={-1}
            className="!text-[clamp(36px,4vw,62px)] !leading-tight mb-6 outline-none"
          >
            {titles[step]}
          </h1>
          {step < 4 ? (
            <div className="grid sm:grid-cols-2 gap-5 stage" key={step}>
              {steps[step].filter(visible).map((k) => (
                <div
                  key={k}
                  className={
                    [
                      'street',
                      'product',
                      'customer',
                      'inputs',
                      'target',
                      'priority',
                      'locality',
                    ].includes(k)
                      ? 'col-span-full'
                      : ''
                  }
                >
                  {k === 'locality' && (
                    <div className="mb-5">
                      <Places select={patch} />
                    </div>
                  )}
                  <label className="field" htmlFor={k}>
                    {labels[k]}
                    {choices[k] ? (
                      <select
                        id={k}
                        className="w-full rounded-xl border border-current/20 h-[52px] bg-[var(--surface)] px-3"
                        value={b[k]}
                        onChange={(e) =>
                          patch({
                            [k]: e.target.value,
                            ...(k === 'registration' ? { gstin: '' } : {}),
                          })
                        }
                      >
                        <option value="">Choose…</option>
                        {choices[k]?.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={k}
                        value={b[k]}
                        aria-invalid={!!errors[k]}
                        readOnly={['pin', 'district', 'state'].includes(k)}
                        className="read-only:opacity-75"
                        inputMode={
                          k === 'mobile'
                            ? 'tel'
                            : k === 'email'
                              ? 'email'
                              : ['spend', 'margin', 'goal'].includes(k)
                                ? 'decimal'
                                : 'text'
                        }
                        maxLength={k === 'gstin' ? 15 : 180}
                        placeholder={
                          examples[k] ||
                          (['pin', 'district', 'state'].includes(k) ? 'Select postal area' : '')
                        }
                        onChange={(e) => patch({ [k]: e.target.value })}
                      />
                    )}
                  </label>
                  {errors[k] && (
                    <div role="alert" className="text-sm text-[var(--accent)] mt-1">
                      {errors[k]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              {steps.map((fields, i) => (
                <details key={i} className="border-b border-current/20 pb-3" open={i === 0}>
                  <summary>{titles[i]}</summary>
                  {fields.filter(visible).map((k) => (
                    <div key={k} className="grid grid-cols-2 gap-3 py-1 text-sm">
                      <span>{labels[k]}</span>
                      <b className="break-words">{b[k] || '—'}</b>
                    </div>
                  ))}
                  <button className="font-semibold text-[var(--accent)] mt-3" type="button" onClick={() => jump(i)}>
                    Edit
                  </button>
                </details>
              ))}
              <div className="rounded-2xl p-5 bg-current/5 text-sm">
                <b>Agent brief</b>
                <div className="my-2">{brief(b)}</div>Only this summary is included from your
                profile when you enable AI chat. Your GSTIN, street address and contact details stay
                out of it.
              </div>
              <label className="flex gap-3 items-start text-sm">
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0"
                  checked={approved}
                  onChange={(e) => confirm(e.target.checked)}
                />
                I confirm these details are accurate. Directory and format checks do not verify
                identity or occupancy.
              </label>
              <label className="flex gap-3 items-start text-sm">
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0"
                  checked={publishListings}
                  onChange={(e) => setPublishListings(e.target.checked)}
                />
                Show my offer and need to potential matches. Other businesses see only the trade,
                broad area and match reasons until both sides approve an introduction.
              </label>
            </div>
          )}
          {msg && (
            <div className="mt-5 text-[var(--accent)]" role="alert">
              {msg}
            </div>
          )}
          <div className="flex justify-between items-center mt-8">
            {step > 0 && (
              <button
                type="button"
                disabled={busy}
                className="flex items-center gap-2"
                onClick={() => jump(step - 1)}
              >
                <ArrowLeft size={16} />
                Back
              </button>
            )}
            <button disabled={busy} className="btn black ml-auto">
              {busy
                ? 'Saving…'
                : step === 4
                  ? sample
                    ? 'Finish preview'
                    : 'Save profile'
                  : 'Continue'}
              {step === 4 ? <Check size={18} /> : <ArrowRight size={18} />}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
