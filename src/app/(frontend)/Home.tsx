'use client'
import { agents } from './agents'
import Chat from './Chat'
import Theme from './Theme'
import Film from './Film'
import Mascot from './Mascot'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Menu,
  Play,
  Plus,
  X,
} from 'lucide-react'

const site = ''
const links = [
  ['how', 'How it works'],
  ['agents', 'AI agents'],
  ['pricing', 'Pricing'],
  ['faq', 'FAQ'],
]
const steps = [
  {
    agent: 2,
    title: 'Tell us what you need',
    copy: 'Start with a voice note. Your Lead turns the details into a brief for the whole team.',
    rows: [
      ['Food-grade jars', '1,000'],
      ['Maximum per jar', '₹15.00'],
      ['Your budget', '₹15,000'],
    ],
  },
  {
    agent: 4,
    title: 'Compare real costs',
    copy: 'The team finds suppliers and negotiates in parallel. Guard catches hidden freight that puts one offer over budget.',
    rows: [
      ['Shree Packaging', '₹14.45'],
      ['Missing freight', '+ ₹0.95'],
      ['Blocked by Guard', '₹15.40'],
    ],
  },
  {
    agent: 3,
    title: 'Buy together, pay less',
    copy: 'Four other founders need the same jars. Pooling combines demand for a better rate, with separate invoices and deliveries.',
    rows: [
      ['Your order', '1,000 jars'],
      ['Four other founders', '4,000 jars'],
      ['Pooled volume', '5,000 jars'],
    ],
  },
  {
    agent: 5,
    title: 'You have the final say',
    copy: 'PackPro offers ₹13.90 a jar, including freight and GST. Review the savings and decide. Nothing goes ahead without your approval.',
    rows: [
      ['1,000 jars × ₹13.90', '₹13,900'],
      ['Your budget', '₹15,000'],
      ['You save', '₹1,100'],
    ],
  },
]
const faq = [
  [
    'Can I place a real order today?',
    'Not yet. The demo uses simulated suppliers and example orders. You can explore the full buying process without placing an order or paying anything.',
  ],
  [
    'What do other founders see?',
    'Your identity, prices and order details stay private. The team pools quantities, not invoices. Each founder gets a separate invoice and delivery.',
  ],
  [
    'Can the agents spend my money?',
    'No. They can find and negotiate deals, but only you can approve a purchase. Declining a deal ends the process without an order.',
  ],
  [
    'How are savings calculated?',
    'We subtract the final cost per unit, including freight and GST, from your maximum price and multiply by your quantity. At ₹13.90 instead of ₹15 for 1,000 jars, that’s ₹1,100.',
  ],
  [
    'Which languages are supported?',
    'VyapaarSetu currently works in English. Hindi support is planned.',
  ],
]
export function Brand() {
  return (
    <a href="/" className="brand">
      <svg width="39" height="34" viewBox="0 0 40 34" fill="var(--accent)" aria-hidden="true">
        <path d="M0 3h11l9 18L29 3h11L25 31H15z" />
        <path d="M14 3h12l-6 12z" />
      </svg>
      VyapaarSetu
    </a>
  )
}
function Signup() {
  return (
    <a className="btn black" href={`${site}/signup`}>
      Get started <ArrowUpRight size={19} />
    </a>
  )
}
function Header() {
  const [open, toggle] = useState(false)
  const [active, setActive] = useState(false)
  useEffect(() => {
    fetch(`${(process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')}/api/auth/me`, { credentials: 'include' })
      .then((r) => setActive(r.ok))
      .catch(() => {})
  }, [])
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === 'Escape') toggle(false)
      }}
    >
      <Brand />
      <nav className={open ? 'open' : ''} onClick={() => toggle(false)}>
        {links.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
        <a className="mobile" href={active ? '/dashboard' : '/login'}>
          {active ? 'Dashboard' : 'Sign in'}
        </a>
      </nav>
      <div className="flex items-center gap-4">
        <Theme />
        {active ? (
          <a href="/dashboard" className="btn black">
            Dashboard <ArrowUpRight size={18} />
          </a>
        ) : (
          <>
            <a className="login" href={active ? '/dashboard' : '/login'}>
              {active ? 'Dashboard' : 'Sign in'}
            </a>
            <Signup />
          </>
        )}
        <button
          aria-label="Toggle navigation"
          className="mobile"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}
function Quote({ step }: { step: number }) {
  const { agent, rows } = steps[step]
  return (
    <div key={step} className="quote">
      <div className="flex items-center gap-4 mb-6">
        <span className="w-24 shrink-0">
          <Mascot index={agent} />
        </span>
        <div>
          <strong>{agents[agent][0]}</strong>
          <small>Example order · 0{step + 1} / 04</small>
        </div>
      </div>
      {rows.map(([name, cost]) => (
        <div className="row" key={name}>
          <span>{name}</span>
          <b>{cost}</b>
        </div>
      ))}
    </div>
  )
}
function Demo({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [step, set] = useState(0)
  const [result, finish] = useState('')
  useEffect(() => {
    ref.current?.showModal()
    return () => ref.current?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-label="Interactive order demo"
    >
      <div className="demo">
        <div className="flex justify-between items-center">
          <small>Simulated supplier demo</small>
          <button aria-label="Close demo" onClick={close}>
            <X />
          </button>
        </div>
        <div aria-live="polite">
          <h3>{result || steps[step].title}</h3>
          <p>
            {result
              ? 'This was a simulation. No order was placed and no payment was made.'
              : steps[step].copy}
          </p>
        </div>
        {!result && (
          <>
            <Quote step={step} />
            <div className="mt-5">
              <Chat index={steps[step].agent} key={step} example />
            </div>
          </>
        )}
        <div className="flex gap-3 items-center mt-6">
          {result ? (
            <>
              <button
                className="btn outlineBtn"
                onClick={() => {
                  finish('')
                  set(0)
                }}
              >
                Replay
              </button>
              <Signup />
            </>
          ) : (
            <>
              {step > 0 && (
                <button aria-label="Previous step" onClick={() => set(step - 1)}>
                  <ArrowLeft />
                </button>
              )}
              {step < 3 ? (
                <button className="btn black ml-auto" onClick={() => set(step + 1)}>
                  {['Find suppliers', 'Pool orders', 'Review deal'][step]} <ArrowRight size={18} />
                </button>
              ) : (
                <>
                  <button className="ml-auto" onClick={() => finish('Deal declined')}>
                    Decline
                  </button>
                  <button className="btn black" onClick={() => finish('Approved · ₹1,100 saved')}>
                    Approve <Check size={18} />
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
export default function App() {
  const [demo, show] = useState(false)
  const [step, setStep] = useState(0)
  const [selected, choose] = useState(2)
  const play = (
    <button className="btn orange" onClick={() => show(true)}>
      <Play size={17} fill="currentColor" />
      Try the demo
    </button>
  )
  return (
    <div id="top">
      <Header />
      <main>
        <section className="hero">
          <div className="intro">
            <h1>
              Small orders.
              <br />
              Big buying{' '}
              <em>
                power.
                <svg viewBox="0 0 245 18" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M3 13Q105 -8 231 7Q253 11 237 12Q131 4 9 18Q-4 18 3 13"
                  />
                </svg>
              </em>
            </h1>
            <p>
              Six AI agents source suppliers, negotiate prices, and pool orders to get your small
              business bulk rates.
            </p>
            <div className="actions">
              {play}
              <Film />
            </div>
          </div>
          <div className="parade">
            {agents.map(([name], i) => (
              <a key={name} aria-label={`Meet ${name}`} href="#agents" onClick={() => choose(i)}>
                <Mascot index={i} />
                <span className="tag">
                  {name} <ArrowDown size={14} />
                </span>
              </a>
            ))}
          </div>
        </section>
        <section id="how" className="dark">
          <div className="wrap split">
            <div>
              <small>How it works</small>
              <h2>
                One request.
                <br />
                One <em>better deal.</em>
              </h2>
              {steps.map(({ title, copy }, i) => (
                <div className="step" key={title}>
                  <button aria-expanded={step === i} onClick={() => setStep(i)}>
                    <span>0{i + 1}</span>
                    {title}
                    <ArrowRight size={21} />
                  </button>
                  {step === i && <p>{copy}</p>}
                </div>
              ))}
            </div>
            <div className="flex flex-col items-center gap-8">
              <Quote step={step} />
              {play}
            </div>
          </div>
        </section>
        <section id="agents" className="wrap text-center">
          <small>Meet the agents</small>
          <h2>
            Six specialists. <em>One team.</em>
          </h2>
          <div className="roster">
            {agents.map(([name], i) => (
              <button key={name} aria-pressed={selected === i} onClick={() => choose(i)}>
                <Mascot index={i} />
                {name}
              </button>
            ))}
          </div>
          <div className="bio" key={selected} aria-live="polite">
            <h3>{agents[selected][1]}</h3>
            <p>{agents[selected][2]}</p>
            <div className="mt-6">
              <Chat index={selected} />
            </div>
          </div>
        </section>
        <div className="wrap split info">
          <section id="pricing">
            <small>Launch pricing</small>
            <h2>
              Pricing, <em>plainly.</em>
            </h2>
            <p>
              A subscription for your six agents, plus a 1.5–3% success fee only on orders where we
              save you money. We’ll confirm your rate before any charge.
            </p>
            <Signup />
          </section>
          <section id="faq">
            <small>FAQ</small>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={19} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </section>
        </div>
      </main>
      <footer>
        <Brand />
        <span>Simulated suppliers · Nothing commits without your approval</span><a href="#top">Back to top ↑</a>
      </footer>
      <Chat floating index={2} />
      {demo && <Demo close={() => show(false)} />}
    </div>
  )
}
