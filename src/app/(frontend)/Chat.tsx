'use client'
import { useRef, useState, useEffect } from 'react'
import { ArrowUp, MessageCircle, X } from 'lucide-react'
import Mascot from './Mascot'
import { agents } from './agents'
import { type Item, money, offer, saving } from './math'
const exampleItem = { quantity: 500, product: 'cotton fabric supply', paise: 12000 }
const prompts = [
  'Find customers and suppliers',
  'Draft a message',
  'How do I start?',
  'How does the bridge work?',
  'Any hidden costs?',
  'Check the maths',
]
export function answer(q: string, i: number, item: Item) {
  const { quantity: n, paise: max, product } = item,
    unit = offer(item),
    standard = Math.round(max * 0.98),
    freight = Math.round((max * 154) / 150)
  const guide: [RegExp, string][] = [
    [
      /approv|declin|reject|decid|buy it|real order|payment|place order/i,
      'Only you can decide. Approve records your decision. Decline ends the request. Neither option spends money or contacts anyone. Close the review to decide later.',
    ],
    [
      /priv|share|identity|my data/i,
      'Your private details stay in your account. Only what you approve is shared with a match. This guided chat stays on this page.',
    ],
    [
      /delivery date|how long|when|timeline|arriv/i,
      'No date is confirmed in this simulation. For a real match, confirm timing, terms and responsibilities in writing before you commit.',
    ],
    [
      /bridge|connect|both sides|supply|demand/i,
      `VyapaarSetu connects supply with demand. For ${product}, Moss looks for the other side of the bridge while Echo finds customers, suppliers and partners.`,
    ],
    [
      /fee|hidden|freight|tax|gst|delivery|shipping|shree|guard|risk/i,
      `Aster checks hidden charges. In this example, one match reaches ${money(freight)} each after extra costs, which is ${money((freight - max) * n)} over your ceiling, so it is blocked.`,
    ],
    [
      /negotiat|lower|cheaper|bargain|discount/i,
      `Pico can draft a message asking for a better rate, clearer terms or a smaller first step. The draft waits for your approval and nothing is sent automatically.`,
    ],
    [
      /compare|customer|supplier|partner|match|why|alternative|best/i,
      `For ${product}, the closest simulated match is ${money(unit)} each. Another is ${money(standard)}, and one is blocked at ${money(freight)} after hidden costs.`,
    ],
    [
      /sav|math|total|budget|cost|price|how much/i,
      `${n} × ${money(unit)} = ${money(n * unit)}. Your ceiling is ${money(n * max)}, so the difference is ${money(saving(item))} before platform charges.`,
    ],
    [
      /pricing|subscription|plan/i,
      'Starter is free. A 1.5–3% success fee applies only on measurable value, confirmed before any charge. No fees are charged in this simulation.',
    ],
    [
      /start|request|voice|sign up|how does|how to/i,
      'Open the workspace and tell the team about your business. Ask for customers, suppliers, partners or a business task. The sample workspace needs no account.',
    ],
    [/role|what do|who|hello|^hi\b|help/i, agents[i][2]],
  ]
  return (
    guide.find(([re]) => re.test(q))?.[1] ||
    'I can explain this simulation, but I don’t know that detail. Try asking about customers, suppliers, partners, costs or approval.'
  )
}
export default function Chat({
  index,

  item,
  example = false,
}: {
  index: number

  item?: Item
  example?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    feed = useRef<HTMLDivElement>(null)
  const [agent, set] = useState(index),
    [log, update] = useState<{ q: string; a: string; i: number }[]>([]),
    [text, write] = useState('')
  function send(value: string) {
    const q = value.trim()
    if (!q) return
    update([...log, { q, a: answer(q, agent, item || exampleItem), i: agent }])
    write('')
  }
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [log, agent])
  return (
    <>
      <button
        className="btn outlineBtn ask"
        onClick={() => ref.current?.showModal()}
        aria-label={`Chat with ${agents[index][0]}`}
      >
        <MessageCircle size={20} />
        <span>{`Chat with ${agents[index][0]}`}</span>
      </button>
      <dialog
        ref={ref}
        className="chat"
        aria-label="Agent chat"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close()
        }}
      >
        <div className="flex flex-col h-full p-5 gap-4">
          <div className="flex items-center justify-between">
            <strong className="text-xl tracking-tight">Ask the team</strong>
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
            Guided chat · {item ? item.product : example ? 'Demo business' : 'Example: garment business'} ·
            Simulated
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
                item ? 'Check the maths' : 'Find customers and suppliers',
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
            <input
              aria-label="Your question"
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
