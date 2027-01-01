'use client'
import { agents } from './agents'
import Chat from './Chat'
import Theme from './Theme'
import Film from './Film'
import Mascot from './Mascot'
import { useEffect, useRef, useState } from 'react'
import {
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
  ['/judge-demo', 'Personal setup'],
]
const steps = [
  {
    agent: 2,
    title: 'Tell us about your business',
    copy: 'Any business, in your own words or voice: a service provider who needs customers, a tailor who needs fabric, a kirana that needs stock. Kito turns your story into a brief for the whole team.',
    rows: [
      ['What you offer', 'Your words'],
      ['Who it is for', 'Your customers'],
      ['What you need', 'Asked, never guessed'],
    ],
  },
  {
    agent: 4,
    title: 'Connect supply and demand',
    copy: 'Business Bridge: the team finds the other side of your need or offer, potential customers on one side and suppliers on the other, and compares full costs. Aster catches hidden charges that put an offer over your limit. Matches are simulated today.',
    rows: [
      ['Your demand', 'What you need'],
      ['Their supply', 'Who can provide it'],
      ['Hidden charges', 'Blocked by Aster'],
    ],
  },
  {
    agent: 3,
    title: 'Pool together, gain scale',
    copy: 'Moss pooling is illustrated with simulated demand: compatible demand or supply is combined for a better rate, with separate invoices and deliveries. There are no live matches until real people join.',
    rows: [
      ['Your need', 'Small alone'],
      ['Compatible owners', 'Simulated today'],
      ['Pooled volume', 'Scale together'],
    ],
  },
  {
    agent: 5,
    title: 'You have the final say',
    copy: 'Whatever your business, you review the full maths and decide. Approvals record your decision only: no real order, payment or message goes ahead without you.',
    rows: [
      ['Full cost', 'Shown exactly'],
      ['Your limit', 'Never crossed'],
      ['Final say', 'Always yours'],
    ],
  },
]
const faq = [
  [
    'Is VyapaarSetu only for buying?',
    'No. It is a personal AI team for any business: services, shops, makers, traders, marketplaces and more. Business Bridge connects any supply with any demand, both sides.',
  ],
  [
    'Can I place a real order today?',
    'Not yet. Demo suppliers and matches are simulated and labelled. You can explore your team, approvals and records without placing an order or paying anything.',
  ],
  [
    'What do other founders see?',
    'Your identity, prices and business details stay private. Moss pooling is illustrated with simulated demand today, and there are no live matches until real people join. When pooling is live, the team will pool compatible supply or demand, not identities, and each owner will keep their own invoice, delivery and decision.',
  ],
  [
    'Can the agents spend my money?',
    'No. They can research, draft, calculate and recommend, but only you can approve a commitment, a message or a payment.',
  ],
  [
    'How are savings calculated?',
    'Deterministic code, never an LLM, does the maths: your limit minus the full landed cost, times quantity, shown step by step before you decide.',
  ],
  [
    'Which languages are supported?',
    'On-device TinyASR voice is live in Hindi, Marathi, Tamil, Telugu and Bengali packs, with Hindi and English interface copy and Suno read-back. Full interface translation for every language is not claimed yet.',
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
    fetch('/workspace')
      .then((r) => r.json())
      .then((d) => setActive(!!d.active))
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
          <a key={id} href={id.startsWith('/') ? id : `#${id}`}>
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
          <small>Step 0{step + 1} / 04</small>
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
      aria-modal="true" aria-labelledby="demo-title"
    >
      <div className="demo">
        <div className="flex justify-between items-center">
          <small>Simulated suppliers and matches · no real orders · any business works</small>
          <button aria-label="Close demo" onClick={close}>
            <X />
          </button>
        </div>
        <div aria-live="polite">
          <h3 id="demo-title">{result || steps[step].title}</h3>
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
                  {['Connect supply and demand', 'Pool together', 'Review and decide'][step]} <ArrowRight size={18} />
                </button>
              ) : (
                <>
                  <button className="ml-auto" onClick={() => finish('Deal declined')}>
                    Decline
                  </button>
                  <button className="btn black" onClick={() => finish('Approved')}>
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
      Try the guided example
    </button>
  )
  return (
    <div id="top">
      <Header />
      <main id="main">
        <section className="hero">
          <div className="intro">
            <h1>
              Any business.
              <br />
              Your own{' '}
              <em>
                team.
                <svg viewBox="0 0 245 18" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M3 13Q105 -8 231 7Q253 11 237 12Q131 4 9 18Q-4 18 3 13"
                  />
                </svg>
              </em>
            </h1>
            <p>
              VyapaarSetu means Business Bridge. Six AI specialists learn any business once,
              then sit between both sides, connecting supply with demand and helping owners
              find potential customers and suppliers. Your personal agent does almost all
              the business work; you approve every commitment.
            </p>
            <p className="sim-badge">Simulated suppliers and matches today · no real orders or payments</p>
            <div className="actions">
              {play}
              <a className="btn outlineBtn" href="/judge-demo">
                Set up your team <ArrowUpRight size={18} />
              </a>
              <Film />
            </div>
          </div>
          <div className="parade" aria-label="Echo, Pico, Kito, Moss, Aster and Tally">
            {agents.map(([name], i) => (
              <a key={name} href="#agents" aria-label={`${name}, ${agents[i][1]}`} onClick={() => choose(i)}>
                <Mascot index={i} />
                <span className="tag">{name}</span>
              </a>
            ))}
          </div>
        </section>
        <section id="how" className="dark">
          <div className="wrap split">
            <div>
              <small>How it works · Business Bridge</small>
              <h2>
                Tell it once.
                <br />
                Your team <em>works.</em>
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
            <h3>{agents[selected][0]} · {agents[selected][1]}</h3>
            <p>{agents[selected][2]}</p>
            <div className="mt-6">
              <Chat index={selected} />
            </div>
          </div>
        </section>
        <div className="wrap split info">
          <section id="pricing">
            <small>Proposed pricing · no billing today</small>
            <h2>
              Pricing, <em>plainly.</em>
            </h2>
            <p>
              Proposed plans, no billing today. A success fee of 1.5–3% applies only where
              VyapaarSetu creates measurable value, and we confirm your rate before any charge.
            </p>
            <div className="plans">
              <div className="plan"><span><strong>Starter</strong><small>Meet your team, personal setup, guided example</small></span><b>₹0</b></div>
              <div className="plan"><span><strong>Growth</strong><small>Six agents, business memory, approvals and records</small></span><b>₹299<small>/month</small></b></div>
              <div className="plan"><span><strong>Scale</strong><small>More requests, pooling and priority support</small></span><b>₹999<small>/month</small></b></div>
            </div>
            <p className="fee-example">
              The success fee applies only to a measurable saving or gain you approve first,
              calculated in the open before any charge.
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
        <nav className="footer-links" aria-label="Footer">
          <a href="/judge-demo">Personal setup</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/contact">Contact</a>
          <a href="#top">Back to top ↑</a>
        </nav>
      </footer>
      <Chat floating index={2} />
      {demo && <Demo close={() => show(false)} />}
    </div>
  )
}
