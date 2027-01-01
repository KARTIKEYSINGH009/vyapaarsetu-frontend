'use client'
import { useRef, useState, useEffect, useId } from 'react'
import { ArrowUp, MessageCircle, X } from 'lucide-react'
import Mascot from './Mascot'
import { agents } from './agents'
import { type Item, money, offer, saving } from './math'
import { seededQuotesFor } from '@/lib/judge-knowledge'
import { routeSpecialists, boundChatLog } from '@/lib/task-routing'
const exampleItem = { quantity: 500, product: 'cotton fabric', paise: 12000 }
const prompts = [
  'Find me customers',
  'Draft a follow-up message',
  'How do I start?',
  'How does pooling work?',
  'Any hidden fees?',
  'Calculate my margin',
]
function answer(q: string, i: number, item?: Item) {
  const n = item?.quantity ?? 0, max = item?.paise ?? 0, product = item?.product ?? "your business",
    unit = item ? offer(item) : null,
    quotes = item ? seededQuotesFor(product, max) : [],
    blocked = quotes.find((q) => q.blocked)
  const guide: [RegExp, string][] = [
    [
      /approv|declin|reject|decid|buy it|real order|payment|place order/i,
      'Only you can decide. Approve records your decision on the simulated deal. Decline ends it. Neither option places a real order, spends money, or contacts anyone.',
    ],
    [
      /priv|share|identity|my data/i,
      'Moss groups compatible supply or demand, not identities. It is illustrated with simulated demand today; there are no live matches until real people join. This guided chat stays on this page.',
    ],
    [
      /delivery date|how long|when|timeline|arriv/i,
      'No delivery date is confirmed. These are simulated offers. For a real purchase, ask for a dispatch date, transit time and a late-delivery policy in writing.',
    ],
    [
      /pool|together|bulk|separate/i,
      unit === null ? 'Moss connects compatible supply and demand for scale, with separate invoices and identities. No seeded or live quote exists for this yet, so no saving is claimed.' : `Moss connects compatible supply and demand for scale, with separate invoices and identities. The seeded simulated price is ${money(unit)} each. No live matches exist until real people join.`,
    ],
    [
      /fee|hidden|freight|tax|gst|delivery|shipping|guard|risk/i,
      `Aster compares the full cost, freight and GST included. An offer that looks cheap but crosses your limit once delivery is added is blocked, never hidden. Platform charges are shown separately before you decide.`,
    ],
    [
      /negotiat|lower|cheaper|bargain|discount/i,
      unit === null ? 'No seeded or live quote exists for this yet, so I will not invent a rate. Pico can draft outreach asking for volume tiers and full landed cost.' : `The seeded simulated rate is ${money(unit)} per unit. For a better deal, ask for volume tiers or flexible delivery and compare totals including freight. I can’t renegotiate simulated offers.`,
    ],
    [
      /compare|alternative|best option|which one/i,
      unit === null ? `Echo found no seeded or live quote for ${product} under your limit yet. Nothing was invented; the team keeps looking and can draft outreach for your yes.` : `Echo compares stated seeded options for ${product} on full cost: best safe is ${money(unit)} each${blocked ? `, and ${blocked.supplier} at ${money(blocked.landedPaise)} is blocked by Aster` : ''}.`,
    ],
    [
      /sav|math|total|budget|how much/i,
      !item ? 'I will not invent a saving. Tell me the item, quantity and your maximum full cost, and Tally will show the exact maths. Seeded examples are labelled simulated.' : unit === null ? `Your ceiling is ${money(n * max)} for ${n.toLocaleString('en-IN')} units. No seeded or live quote exists yet, so no total or saving is claimed.` : `${n} × ${money(unit)} = ${money(n * unit)}. Your ceiling is ${money(n * max)}, so the difference is ${money(saving(item))} before platform charges.`,
    ],
    [
      /pricing|subscription|plan/i,
      'Proposed plans are Starter ₹0, Growth ₹299/month and Scale ₹999/month, with no billing today. A 1.5–3% success fee applies only on measurable value created, confirmed before any charge.',
    ],
    [
      /start|request|sign up|how does|how to/i,
      'Start with Personal setup on this page: no account needed. Tell VyapaarSetu about your business once, what you offer, who you serve, where you work and what you need, and your team starts from that knowledge.',
    ],
    [
      /customer|client|sell|buyer|lead|market|promot/i,
      'Echo can look for the demand side of your business: who needs what you offer, where they are, and what they care about. Tell us your offer, your ideal customer and your city in Personal setup, and the team builds a plan. Matches are simulated until real people join, and nothing is sent without your approval.',
    ],
    [
      /draft|message|follow.?up|write|whatsapp|email/i,
      'Pico drafts messages, counters and follow-ups in your words. Share who it is for and what outcome you want, and you approve the exact text before anything is sent. Nothing is auto-sent.',
    ],
    [
      /margin|profit/i,
      'Tally calculates margin only from numbers you give: selling price minus full cost, including delivery and tax where they apply. Share those two numbers and the maths is shown exactly, never guessed.',
    ],
    [
      /supplier|vendor|source|buy|need|stock|material/i,
      'Tell the team what you need, how much, your maximum full cost and where you work. Echo compares options, Aster blocks hidden charges, and Tally shows the full maths. Suppliers here are simulated and labelled; no real order is placed.',
    ],
    [
      /language|hindi|voice|speak|marathi|tamil|telugu|bengali/i,
      'Voice works on your device with TinyASR packs for English, Hindi, Marathi, Gujarati, Tamil, Telugu and Bengali, so audio does not leave your phone. Interface copy is Hindi and English today.',
    ],
    [
      /data|privacy|saved|export|delete/i,
      'Personal setup keeps your answers in this browser session and saves nothing to our servers. Signed-in workspaces save your business memory, requests and approvals so your team can work; see the Privacy page in the footer.',
    ],
    [/role|what do|who|hello|^hi\b|help/i, agents[i][2]],
  ]
  return (
    guide.find(([re]) => re.test(q))?.[1] ||
    'I can help with that once I know your business. Tell me what you offer or need, who it is for, and where you work, or open Personal setup on this page and your team will start from your answers. Meanwhile, ask me about customers, suppliers, pooling, pricing, margins or approval.'
  )
}
export default function Chat({
  index,
  floating = false,
  item,
  example = false,
}: {
  index: number
  floating?: boolean
  item?: Item
  example?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    feed = useRef<HTMLDivElement>(null)
  const [nearFooter, setNearFooter] = useState(false)
  const [agent, set] = useState(index)
  const uid = useId().replace(/:/g, ''),
    [log, update] = useState<{ q: string; a: string; i: number }[]>([]),
    [text, write] = useState('')
  function send(value: string) {
    const q = value.trim()
    if (!q) return
    // Route the task to the right specialist, whatever the business is.
    const routed = routeSpecialists(q, agent)[0]
    set(routed)
    update(boundChatLog([...log, { q, a: answer(q, routed, item || (example ? exampleItem : undefined)), i: routed }]))
    write('')
  }
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [log, agent])
  useEffect(() => {
    if (!floating) return
    const footer = document.querySelector('footer')
    if (!footer) return
    const observer = new IntersectionObserver(([entry]) => setNearFooter(entry.isIntersecting), { rootMargin: '0px 0px 96px 0px' })
    observer.observe(footer)
    return () => observer.disconnect()
  }, [floating])
  return (
    <>
      <button
        className={floating ? `chat-fab${nearFooter ? ' chat-fab-hidden' : ''}` : 'btn outlineBtn ask'}
        onClick={() => ref.current?.showModal()}
        aria-label={`Chat with ${agents[index][0]}`} aria-hidden={floating && nearFooter} tabIndex={floating && nearFooter ? -1 : undefined}
      >
        <MessageCircle size={20} />
        <span>{floating ? 'Ask an agent' : `Chat with ${agents[index][0]}`}</span>
      </button>
      <dialog
        ref={ref}
        className="chat"
        aria-modal="true" aria-labelledby={`agent-chat-title-${uid}`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close()
        }}
      >
        <div className="flex flex-col h-full p-5 gap-4">
          <div className="flex items-center justify-between">
            <strong id={`agent-chat-title-${uid}`} className="text-xl tracking-tight">Ask the team</strong>
            <button aria-label="Close chat" onClick={() => ref.current?.close()}>
              <X />
            </button>
          </div>
          <div className="flex justify-between gap-1">
            {agents.map(([name], i) => (
              <button
                key={name}
                aria-label={name}
                title={name}
                aria-pressed={agent === i}
                className="flex-1 rounded-xl aria-pressed:bg-orange-400/20"
                onClick={() => set(i)}
              >
                <Mascot index={i} />
              </button>
            ))}
          </div>
          <div className="text-sm opacity-75 truncate">
            Guided chat · {item ? item.product : example ? 'Guided example' : 'Any business'} · Simulated suppliers and matches · no real orders
          </div>
          <div
            ref={feed}
            role="log"
            className="flex-1 overflow-y-auto text-[15px] space-y-3 break-words"
          >
            {log.map(({ q, a, i }, n) => (
              <div key={n} className="space-y-3">
                <div className="ml-auto p-3 bg-[#252422] text-white rounded-2xl w-fit max-w-[88%]">
                  {q}
                </div>
                <div className="reply">
                  <strong>{agents[i][0]}</strong>
                  {a}
                </div>
              </div>
            ))}
            {log.at(-1)?.i !== agent && (
              <div className="reply">
                <strong>{agents[agent][0]}</strong>
                {agents[agent][2]}
              </div>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {[
              ...new Set([
                prompts[agent],
                item ? 'Show the savings' : 'Find me customers',
                'How does approval work?',
              ]),
            ].map((q) => (
              <button
                key={q}
                onClick={() => send(q)}
                className="border border-current/25 rounded-full px-3 py-2 text-xs hover:text-orange-600"
              >
                {q}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2 items-center"
            onSubmit={(e) => {
              e.preventDefault()
              send(text)
            }}
          >
            <label className="sr-only" htmlFor={`agent-chat-input-${uid}`}>Your question</label>
            <input
              id={`agent-chat-input-${uid}`}
              value={text}
              maxLength={400}
              onChange={(e) => write(e.target.value)}
              className="flex-1 min-w-0 border border-current/25 rounded-full px-4 py-3 font-normal"
              placeholder={`Ask ${agents[agent][0]}…`}
            />
            <button
              disabled={!text.trim()}
              aria-label="Send question"
              className="grid place-items-center bg-orange-600 text-white rounded-full size-12"
            >
              <ArrowUp />
            </button>
          </form>
        </div>
      </dialog>
    </>
  )
}
