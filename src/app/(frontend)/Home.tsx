'use client'
import gsap from 'gsap'
import { agents } from './agents'
import Chat from './Chat'
import Theme from './Theme'
import Film from './Film'
import Mascot from './Mascot'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Menu, Play, Plus, X } from 'lucide-react'

const site = ''
const links = [
  ['how', 'How it works'],
  ['workspace', 'Workspace'],
  ['agents', 'AI agents'],
  ['pricing', 'Pricing'],
  ['faq', 'FAQ'],
]
const steps = [
  {
    agent: 2,
    title: 'Tell us about your business',
    copy: 'Start with a voice note. Tell Kito what you offer, what you need and who you want to reach.',
    rows: [
      ['You offer', 'Garments'],
      ['You need', 'Cotton fabric'],
      ['You want', 'More customers'],
    ],
  },
  {
    agent: 4,
    title: 'Connect both sides',
    copy: 'Echo finds customers, suppliers and partners. Moss connects supply with demand across the bridge.',
    rows: [
      ['Customers nearby', '12 matches'],
      ['Fabric suppliers', '5 matches'],
      ['Partner shops', '3 matches'],
    ],
  },
  {
    agent: 3,
    title: 'Work gets done',
    copy: 'Pico drafts messages and follow-ups. Tally checks the maths and Aster blocks hidden costs.',
    rows: [
      ['Message draft', 'Ready'],
      ['Margin check', 'Exact'],
      ['Hidden costs', 'Blocked'],
    ],
  },
  {
    agent: 5,
    title: 'You have the final say',
    copy: 'Review matches, drafts and costs in one place. Nothing is sent, spent or committed without your approval.',
    rows: [
      ['Best match', 'Café uniforms'],
      ['Expected value', '₹42,000'],
      ['Your approval', 'Required'],
    ],
  },
]
const faq = [
  [
    'Who is VyapaarSetu for?',
    'Any business owner: a tailor, kirana, service provider, seller, manufacturer, trader or marketplace. Tell the team about your business once, then it works on your behalf with your approval.',
  ],
  [
    'What is saved or shared?',
    'Signed-in workspaces save business requests, matches, decisions, preferences and recent chats. Export these from Account. AI is optional: enabling it shares recent context and attachments with the configured provider. Review Tools before sharing confidential information.',
  ],
  [
    'Are matches real today?',
    'Not yet. Matches and offers in the demo are simulated and labelled. You can explore the full workspace without contacting anyone or paying anything.',
  ],
  [
    'What do other businesses see?',
    'Your private requests stay in your account. Only details you approve are shared with a match.',
  ],
  [
    'Can the agents spend my money?',
    'No. Approvals record your decision. Nothing is sent, spent or committed without your approval, and payments stay with you.',
  ],
  [
    'How does the Business Bridge work?',
    'One side has supply, the other side has demand. VyapaarSetu sits between them, finds the right match and helps both sides move forward with clear maths and approval.',
  ],
  [
    'Which languages are supported?',
    'The workspace works in English today, with on-device voice for Indian languages where your browser supports it.',
  ],
]
export function Brand() {
  return (
    <a href="/" className="brand">
      <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
        <path fill="#ff6434" d="M1 7H12Q17 7 20 14L29 34L25 44Q18 44 15 37Z" />
        <path fill="#ffae53" d="M19 42Q23 40 26 29L32 12Q34 5 42 5H48L33 38Q29 47 19 42" />
      </svg>{' '}
      <span>VyapaarSetu</span>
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
          <small>Example business · 0{step + 1} / 04</small>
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
      aria-label="Interactive business demo"
    >
      <div className="demo">
        <div className="flex justify-between items-center">
          <small>Simulated business demo</small>
          <button aria-label="Close demo" onClick={close}>
            <X />
          </button>
        </div>
        <div aria-live="polite">
          <h3>{result || steps[step].title}</h3>
          <p>
            {result
              ? 'This was a simulation. Nobody was contacted and no payment was made.'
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
                  {['Find matches', 'Draft next step', 'Review'][step]} <ArrowRight size={18} />
                </button>
              ) : (
                <>
                  <button className="ml-auto" onClick={() => finish('Match declined')}>
                    Decline
                  </button>
                  <button className="btn black" onClick={() => finish('Approved · ready when you are')}>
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
function BusinessBridgeVisual() {
  const paths = [
    'M126 142 C240 142 282 226 380 306',
    'M116 286 C228 286 286 302 380 322',
    'M634 142 C520 142 478 226 380 306',
    'M644 286 C532 286 474 302 380 322',
    'M380 322 C448 386 540 420 646 438',
    'M380 322 C312 386 220 420 114 438',
  ]
  const nodes = [
    [126, 142, 'Suppliers', '#ffb15c'],
    [116, 286, 'Makers & sellers', '#8fd0b2'],
    [634, 142, 'Customers', '#ff8553'],
    [644, 286, 'Partners', '#f4d58a'],
  ] as const
  return (
    <div className="bridge-visual" aria-hidden="true">
      <svg viewBox="0 0 760 620" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="bridgeGlow" cx="50%" cy="48%" r="52%">
            <stop offset="0%" stopColor="#ff8553" stopOpacity=".2" />
            <stop offset="58%" stopColor="#ff8553" stopOpacity=".06" />
            <stop offset="100%" stopColor="#ff8553" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="380" cy="322" r="252" fill="url(#bridgeGlow)" />
        <circle className="bridge-orbit" cx="380" cy="322" r="218" />
        <circle className="bridge-orbit bridge-orbit-inner" cx="380" cy="322" r="154" />
        {paths.map((d, i) => (
          <g key={d}>
            <path className="bridge-path" d={d} style={{ animationDelay: `${i * -1.15}s` }} />
            <circle className="bridge-pulse" r="5">
              <animateMotion dur={`${5.2 + i * 0.45}s`} begin={`${i * -0.9}s`} repeatCount="indefinite" path={d} />
            </circle>
          </g>
        ))}
        <path className="bridge-cable" d="M92 474 Q380 382 668 474" />
        <path className="bridge-deck" d="M72 486 Q380 402 688 486" />
        {[150, 225, 300, 460, 535, 610].map((x) => (
          <path key={x} className="bridge-hanger" d={`M${x} ${x < 380 ? 452 - (x - 150) * 0.12 : 416 + (x - 460) * 0.12} V${x < 380 ? 466 - (x - 150) * 0.1 : 438 + (x - 460) * 0.1}`} />
        ))}
        <path className="bridge-tower" d="M258 226 V452 M502 226 V452" />
        <path className="bridge-cable" d="M92 474 Q258 330 380 430 Q502 330 668 474" />
        <text className="bridge-side" x="126" y="76" textAnchor="middle">SUPPLY</text>
        <text className="bridge-side" x="634" y="76" textAnchor="middle">DEMAND</text>
        {nodes.map(([x, y, label, color]) => (
          <g key={label} className="bridge-node">
            <circle cx={x} cy={y} r="34" />
            <circle cx={x} cy={y} r="7" fill={color} />
            <rect x={x - 78} y={y + 46} width="156" height="34" rx="17" />
            <text x={x} y={y + 68} textAnchor="middle">{label}</text>
          </g>
        ))}
        <g className="bridge-endpoint">
          <circle cx="114" cy="438" r="8" />
          <circle cx="646" cy="438" r="8" />
          <text x="114" y="528" textAnchor="middle">What you offer</text>
          <text x="646" y="528" textAnchor="middle">What they need</text>
        </g>
      </svg>
      <div className="bridge-team">
        <span className="bridge-agent bridge-agent-side"><Mascot index={0} /></span>
        <span className="bridge-agent bridge-agent-main"><Mascot index={2} /></span>
        <span className="bridge-agent bridge-agent-side"><Mascot index={3} /></span>
      </div>
      <div className="bridge-team-label">Your agent team</div>
    </div>
  )
}
export default function App() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .from('.splash path', {
          y: 35,
          opacity: 0,
          stagger: 0.085,
          duration: 0.44,
          ease: 'back.out(2)',
        })
        .from('.splash span', { opacity: 0, x: 25, duration: 0.34 }, 0.3)
        .to('.splash', { yPercent: -101, duration: 0.52, ease: 'power3.inOut' }, 0.88)
        .from('.intro>*', { y: 22, opacity: 0, stagger: 0.08, duration: 0.5 }, 1.1)
    })
    return () => ctx.revert()
  }, [])
  const [units, amount] = useState(1000)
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
      <div className="splash" aria-hidden="true" inert>
        <Brand />
      </div>
      <div className="dawn">
        <Header />
        <BusinessBridgeVisual />
        <section className="hero">
          <div className="intro">
            <h1>
              Any business.
              <br />
              Your own
              <br />
              <em>team.</em>
            </h1>
            <p>
              VyapaarSetu means Business Bridge. Your personal AI agent team connects supply and
              demand, finds customers, suppliers and partners, and does almost all the business
              work with your approval.
            </p>
            <div className="actions">
              <a className="btn orange" href="/preview">
                Try the workspace <ArrowUpRight size={18} />
              </a>
              <Film />
            </div>
          </div>
        </section>
      </div>
      <main>
        <section id="how" className="dark">
          <div className="wrap split">
            <div>
              <small>How it works · simulated example</small>
              <h2>
                One business.
                <br />
                One <em>bridge.</em>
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
        <Showcase />
        <section className="wrap">
          <small>Business briefs</small>
          <h2>
            What do you <em>need?</em>
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              ['Tailor', 'Find customers for uniforms and a reliable fabric supplier.'],
              ['Kirana', 'Find stock, compare costs and reach nearby buyers.'],
              ['Service provider', 'Find clients and draft my first message to them.'],
            ].map(([title, q]) => (
              <a
                key={title}
                href={'/preview?brief=' + encodeURIComponent(q)}
                className="border-t border-current/30 pt-6 group"
              >
                <h3 className="flex justify-between">
                  {title}
                  <ArrowUpRight className="group-hover:translate-x-1 transition" />
                </h3>
                <p>{q}</p>
              </a>
            ))}
          </div>
        </section>
        <section className="dark">
          <div className="wrap split">
            <h2>
              Before you <em>approve.</em>
            </h2>
            <div>
              {[
                'Check the full cost, margin and hidden charges.',
                'Confirm who the match is and what happens next.',
                'Review the draft. Nothing sends without your approval.',
              ].map((x) => (
                <div key={x} className="flex gap-4 py-5 border-b border-white/25 text-lg">
                  <Check className="shrink-0 text-orange-400" />
                  {x}
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap split" id="estimate">
          <div>
            <small>Interactive example</small>
            <h2>
              See the <em>difference.</em>
            </h2>
            <p>
              Move the slider to see an example value difference when better matches improve your
              rate by ₹1.10 a unit, before fees.
            </p>
          </div>
          <div>
            <div className="flex justify-between font-semibold text-xl">
              <label htmlFor="units">Units a month</label>
              {units.toLocaleString('en-IN')} units
            </div>
            <input
              className="w-full my-7 accent-[var(--accent)]"
              type="range"
              id="units"
              min={100}
              max={10000}
              step={100}
              value={units}
              onChange={(e) => amount(+e.target.value)}
            />
            <small>Example value difference</small>
            <h2>₹{Math.round(units * 1.1).toLocaleString('en-IN')}</h2>
            {play}
          </div>
        </section>
        <div className="wrap split info">
          <section id="pricing">
            <small>Proposed pricing · no billing today</small>
            <h2>
              Pricing, <em>plainly.</em>
            </h2>
            <p>
              Starter is free, with Growth and Scale for heavier use. A 1.5–3% success fee applies
              only on measurable value, confirmed with you before any charge.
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
      <footer className="end">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr] w-full">
          <div>
            <Brand />
            <p className="my-5">Any business. Your personal agent team.</p>
            <a href="/signup" className="btn orange">
              Create workspace <ArrowUpRight size={17} />
            </a>
          </div>
          <div>
            <small>Product</small>
            {links.map(([id, label]) => (
              <a key={id} href={'#' + id}>
                {label}
              </a>
            ))}
          </div>
          <div>
            <small>Explore</small>
            <a href="/preview">Sample workspace</a>
            <a href="#estimate">Value example</a>
            <a href="/login">Sign in</a>
            <a href="/vyapaarsetu.mp4" download>
              Download film
            </a>
          </div>
        </div>
        <div className="border-t border-current/20 pt-6 mt-16 flex flex-wrap gap-4 justify-between text-sm">
          <span>© VyapaarSetu · TEAM SON</span>
          <span>Matches and offers are simulations today.</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>

      {demo && <Demo close={() => show(false)} />}
    </div>
  )
}

function Showcase() {
  const [i, set] = useState(0)
  const [name, q, a, price, detail] = [
    [
      'Customers',
      'Who could buy from me nearby?',
      'Echo found cafés that need uniforms and shops looking for tailoring partners. Matches are simulated today.',
      '12',
      'Potential customers',
    ],
    [
      'Suppliers',
      'Who can supply cotton fabric?',
      'Moss connected your demand with fabric suppliers on the other side of the bridge, with full costs compared.',
      '5',
      'Supplier matches',
    ],
    [
      'Approval',
      'What needs my yes?',
      'Pico drafted the first message and Tally checked the margin. Nothing sends until you approve.',
      '1',
      'Draft waiting',
    ],
  ][i]
  const id = [4, 3, 5][i]
  return (
    <section id="workspace" className="bg-[#cbded5] text-[#112e29]">
      <div className="wrap">
        <small>Inside the workspace</small>
        <h2>
          One workspace. <em>Both sides.</em>
        </h2>
        <div className="grid md:grid-cols-[1fr_3fr] rounded-3xl overflow-hidden shadow-xl bg-[#fafbf7]">
          <div className="flex md:flex-col p-3 gap-1 bg-[#193d36] text-white">
            {['Customers', 'Suppliers', 'Approval'].map((x, j) => (
              <button
                key={x}
                aria-pressed={i === j}
                onClick={() => set(j)}
                className="rounded-xl flex-1 md:flex-none text-left p-3 aria-pressed:bg-white/20 hover:bg-white/10"
              >
                {x}
              </button>
            ))}
          </div>
          <div className="p-6 md:p-12">
            <div className="flex justify-between border-b border-black/15 pb-5">
              <b>Garment business</b>Sample
            </div>
            <div
              key={name}
              className="stage grid sm:grid-cols-[2fr_1fr] gap-6 items-center py-8 min-h-64"
              aria-live="polite"
            >
              <div>
                <div className="ml-auto w-fit bg-[#e6ede6] rounded-2xl px-5 py-3">{q}</div>
                <div className="flex items-center gap-2 mt-4">
                  <div className="w-16">
                    <Mascot index={id} />
                  </div>
                  <b>{agents[id][0]}</b>
                </div>
                {a}
              </div>
              <div className="rounded-2xl p-6 bg-[#ffe4cd]">
                {detail}
                <div className="text-3xl tracking-tight font-semibold">{price}</div>
              </div>
            </div>
            <a href="/preview" className="btn black">
              Open workspace <ArrowUpRight size={18} />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
