'use client'
import { useRef, useState, useEffect } from 'react'
import { ArrowUp, MessageCircle, X } from 'lucide-react'
import Mascot from './Mascot'
import { agents } from './agents'
import { type Item, money, offer, saving } from './math'
const exampleItem = { quantity: 1000, product: 'food-grade jars', paise: 1500 }
const prompts = [
  'Compare suppliers',
  'Can I get a lower price?',
  'How do I start?',
  'How does pooling work?',
  'Any hidden fees?',
  'Show the savings',
]
function answer(q: string, i: number, item: Item) {
  const { quantity: n, paise: max, product } = item,
    unit = offer(item),
    standard = Math.round(max * 0.98),
    freight = Math.round((max * 154) / 150)
  const guide: [RegExp, string][] = [
    [
      /approv|declin|reject|decid|buy it|real order|payment|place order/i,
      'Only you can decide. Approve records the simulated deal in History. Decline ends the request. Neither option spends money or contacts a supplier. Close the review to decide later.',
    ],
    [
      /priv|share|identity|my data/i,
      'Pooling groups quantities, not identities. Other buyers do not see your order details. This guided chat stays on this page.',
    ],
    [
      /delivery date|how long|when|timeline|arriv/i,
      'No delivery date is confirmed. These are simulated offers. For a real purchase, ask for a dispatch date, transit time and a late-delivery policy in writing.',
    ],
    [
      /pool|together|bulk|separate/i,
      `Pooling combines matching requests to unlock volume pricing. Your ${n} units still ship separately with a separate invoice. Compared with JarWala, the pooled offer saves ${money((standard - unit) * n)}.`,
    ],
    [
      /fee|hidden|freight|tax|gst|delivery|shipping|shree|guard|risk/i,
      `PackPro includes freight and GST. With freight, Shree reaches ${money(freight)} each — ${money((freight - max) * n)} over budget. The example excludes platform charges.`,
    ],
    [
      /negotiat|lower|cheaper|bargain|discount/i,
      `The pooled rate is ${money(unit)} per unit. For a better deal, ask for volume tiers or flexible delivery and compare totals including freight. I can’t renegotiate simulated offers.`,
    ],
    [
      /compare|supplier|why|alternative|best|packpro|jarwala/i,
      `For ${product}, PackPro is lowest at ${money(unit)} each with pooling. JarWala is ${money(standard)} separately. Shree is over budget at ${money(freight)} including freight.`,
    ],
    [
      /sav|math|total|budget|cost|price|how much/i,
      `${n} × ${money(unit)} = ${money(n * unit)}. Your ceiling is ${money(n * max)}, so the difference is ${money(saving(item))} before platform charges.`,
    ],
    [
      /pricing|subscription|plan/i,
      'Launch pricing includes a subscription plus a 1.5–3% success fee on orders with savings. No fees are charged in this simulation.',
    ],
    [
      /start|request|voice|sign up|how does|how to/i,
      'Open the dashboard and choose New request. Type or dictate your item, add a quantity and maximum unit price, then compare offers. The sample workspace needs no account.',
    ],
    [/role|what do|who|hello|^hi\b|help/i, agents[i][2]],
  ]
  return (
    guide.find(([re]) => re.test(q))?.[1] ||
    'I can explain this simulation, but I don’t know that detail. Try asking about freight, supplier options, pooling, savings or approval.'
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
  const [agent, set] = useState(index), [fabVisible, setFabVisible] = useState(!floating),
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
  useEffect(() => {
    if (!floating) return
    const onScroll = () => {
      const footer = document.querySelector('footer')
      const nearFooter = footer ? footer.getBoundingClientRect().top < innerHeight - 40 : false
      setFabVisible(scrollY > innerHeight * 0.65 && !nearFooter)
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [floating])
  return (
    <>
      <button
        className={floating ? `chat-fab${fabVisible ? '' : ' chat-fab-hidden'}` : 'btn outlineBtn ask'}
        onClick={() => ref.current?.showModal()}
        aria-label={`Chat with ${agents[index][0]}`}
      >
        <MessageCircle size={20} />
        <span>{floating ? 'Ask an agent' : `Chat with ${agents[index][0]}`}</span>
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
            Guided chat · {item ? item.product : example ? 'Demo order' : 'Example: 1,000 jars'} ·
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
                item ? 'Show the savings' : 'Compare suppliers',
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
