'use client'
import { useState, useRef, useEffect } from 'react'
import type { Purchase } from '@/payload-types'
import {
  ArrowRight,
  Boxes,
  Check,
  ChevronRight,
  Clock3,
  LogOut,
  Mic,
  Package,
  Plus,
  Search,
  TrendingDown,
  X,
} from 'lucide-react'
import Chat from './Chat'
import Theme from './Theme'
import { agents } from './agents'
import { offer, money, saving } from './math'
import { Brand } from './Home'
import { request } from './request'
import Mascot from './Mascot'
type Item = Pick<Purchase, 'id' | 'product' | 'paise' | 'quantity' | 'status'>
const tabs = ['Overview', 'Approvals', 'History']
function Voice({ fill }: { fill: (s: string) => void }) {
  const [listening, set] = useState(false),
    [msg, warn] = useState('')
  const current = useRef<{ abort: () => void } | null>(null)
  useEffect(() => () => current.current?.abort(), [])
  function start() {
    if (listening) {
      current.current?.abort()
      return
    }
    const w = window as Window & { SpeechRecognition?: any; webkitSpeechRecognition?: any }
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Recognition)
      return warn('Voice input is unavailable in this browser. Type the item instead.')
    const input = new Recognition()
    current.current = input
    input.lang = 'en-IN'
    input.onresult = (e: { results: { transcript: string }[][] }) =>
      fill(e.results[0][0].transcript.slice(0, 90))
    input.onend = () => set(false)
    input.onerror = () => warn('Could not hear you. Try again or type the item.')
    warn('')
    set(true)
    try {
      input.start()
    } catch {
      set(false)
      warn('Microphone not available.')
    }
  }
  return (
    <>
      <button
        type="button"
        className={`absolute bottom-3 right-3 p-1 rounded-full ${listening ? 'bg-red-100 text-red-700' : ''}`}
        aria-label="Dictate item"
        onClick={start}
      >
        <Mic size={20} />
      </button>
      <span role="status" className="absolute top-full left-0 text-xs">
        {listening ? 'Listening for item name…' : msg}
      </span>
    </>
  )
}
export default function Board({
  name,
  initial,
  sample = false,
}: {
  name: string
  initial: Item[]
  sample?: boolean
}) {
  const [rows, setRows] = useState(initial),
    [tab, select] = useState(0),
    [query, search] = useState(''),
    [id, open] = useState(''),
    [product, fill] = useState(''),
    [error, warn] = useState(''),
    [busy, set] = useState(false),
    [agent, choose] = useState(2)
  const modal = useRef<HTMLDialogElement>(null)
  const row = rows.find((r) => r.id === id)
  const pending = rows.filter((r) => r.status === 'Review'),
    approved = rows.filter((r) => r.status === 'Approved')
  const visible = rows.filter(
    (r) =>
      (!tab || (tab === 1) === (r.status === 'Review')) &&
      r.product.toLowerCase().includes(query.toLowerCase()),
  )
  const metrics = [
    [Boxes, 'Total requests', rows.length, 'bg-[#e3e2ff]'],
    [Clock3, 'Awaiting approval', pending.length, 'bg-[#ffedc2]'],
    [
      TrendingDown,
      'Approved savings',
      money(approved.reduce((a, b) => a + saving(b), 0)),
      'bg-[#d4f2df]',
    ],
  ] as const
  function show(item: string) {
    warn('')
    fill('')
    open(item)
    modal.current?.showModal()
  }
  async function perform(fn: () => Promise<void>) {
    set(true)
    warn('')
    try {
      await fn()
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      set(false)
    }
  }
  function decide(status: 'Approved' | 'Declined') {
    if (!row) return
    perform(async () => {
      if (!sample) await request({ action: 'decide', id, status })
      setRows(rows.map((r) => (r.id === id ? { ...r, status } : r)))
      select(2)
      search('')
    })
  }
  const navigation = (
    <div className="flex gap-1 rounded-full bg-black/5 p-1 text-sm font-medium">
      {tabs.map((t, i) => (
        <button
          key={t}
          className={`px-4 py-2 rounded-full transition ${tab === i ? 'bg-white shadow-sm' : 'text-stone-600 hover:text-black'}`}
          onClick={() => {
            select(i)
            search('')
          }}
        >
          {t}
        </button>
      ))}
    </div>
  )
  return (
    <main className="min-h-dvh pb-14 tracking-tight">
      <div className="flex items-center justify-between px-[5%] py-5 border-b border-black/10">
        <Brand />
        <div className="hidden md:block">{navigation}</div>
        <div className="flex items-center gap-3">
          <Theme />
          {sample ? (
            <a href="/signup" className="btn black !text-sm !px-5 !h-11">
              Sign up <ArrowRight size={16} />
            </a>
          ) : (
            <button
              disabled={busy}
              className="flex gap-3 items-center font-medium text-sm"
              onClick={() =>
                perform(async () => {
                  await request({ action: 'logout' })
                  location.replace('/')
                })
              }
            >
              <span className="rounded-full bg-[#ffd6bc] w-10 h-10 grid place-items-center uppercase">
                {name[0]}
              </span>
              Log out <LogOut size={17} />
            </button>
          )}
        </div>
      </div>
      <div className="flex justify-center mt-5 md:hidden">{navigation}</div>
      <div className="max-w-[1320px] w-[91%] mx-auto">
        <div className="flex justify-between my-5 text-sm text-stone-600 gap-4">
          <span>{sample ? 'Sample workspace · Changes are temporary' : 'Private workspace'}</span>
          <span>Simulated suppliers · No real orders</span>
        </div>
        {error && !id && <div role="alert">{error}</div>}
        <div className="bg-[#ffe3cf] rounded-[30px] relative overflow-hidden md:px-11 px-6 pt-8 md:pb-9 text-center md:text-left">
          <h1 className="!text-[clamp(42px,5vw,76px)] !leading-[1.1] mb-3 md:max-w-[55%] break-words">
            Hello, <em>{name.split(' ')[0]}.</em>
          </h1>
          <p className="md:max-w-[50%]">
            {pending.length
              ? `${pending.length} ${pending.length === 1 ? 'deal is' : 'deals are'} ready for your review.`
              : 'What can we help you source today?'}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <button className="btn black !h-12 !text-base" onClick={() => show('new')}>
              <Plus size={18} />
              New request
            </button>
            {!sample && (
              <a href="/agent-flow" className="btn !h-12 !text-base border border-black/20 bg-white">
                Personal agent
              </a>
            )}
            <a href="/judge-demo" className="btn !h-12 !text-base border border-black/20 bg-white">
              Judge demo
            </a>
          </div>
          <div className="flex items-end w-full max-w-[500px] mx-auto md:w-[47%] md:absolute md:right-[2%] md:bottom-1/2 md:translate-y-1/2">
            {[0, 2, 4].map((i) => (
              <div key={i} className={i === 2 ? 'w-[46%] -mx-[12%]' : 'w-[39%]'}>
                <Mascot index={i} />
              </div>
            ))}
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 md:gap-5 my-5">
          {metrics.map(([Icon, label, value, tint]) => (
            <div
              key={label}
              className="bg-white rounded-3xl border border-black/5 p-4 md:p-6 flex gap-4 items-center"
            >
              <span className={`grid place-items-center w-11 h-11 rounded-2xl shrink-0 ${tint}`}>
                <Icon size={21} />
              </span>
              <div className="flex flex-1 items-center justify-between sm:block">
                <div className="text-sm text-stone-600 font-medium">{label}</div>
                <strong className="text-2xl md:text-3xl tracking-[-.055em] break-all">
                  {value}
                </strong>
              </div>
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-[1fr_320px] gap-5 items-start">
          <section className="rounded-3xl p-5 md:p-7 bg-white border border-black/5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <h3 className="!text-2xl !mb-0">{tab ? tabs[tab] : 'Buying requests'}</h3>
              <label className="flex items-center gap-2 border border-black/15 px-3 py-2 rounded-full text-sm">
                <Search size={16} />
                <input
                  type="search"
                  aria-label="Search requests"
                  placeholder="Search requests"
                  className="w-32"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            </div>
            {visible.map((r) => (
              <button
                className="group flex text-left gap-3 md:gap-5 items-center w-full py-4 border-t border-black/10"
                key={r.id}
                onClick={() => show(r.id)}
              >
                <Package className="hidden sm:block text-stone-400" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate group-hover:text-orange-600">
                    {r.product}
                  </div>
                  <div className="text-sm text-stone-500">
                    {r.quantity.toLocaleString('en-IN')} units · {money(offer(r))} each
                  </div>
                </div>
                <b className="hidden sm:block font-semibold">{money(offer(r) * r.quantity)}</b>
                <span
                  className={`text-xs font-semibold rounded-full px-3 py-1.5 ${r.status === 'Review' ? 'bg-amber-100 text-amber-900' : r.status === 'Approved' ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-100'}`}
                >
                  {r.status}
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
            {!visible.length && (
              <div className="text-center py-10">
                <div className="max-w-32 mx-auto">
                  <Mascot index={3} />
                </div>
                <strong className="text-xl">
                  {query
                    ? 'No matches'
                    : tab === 1
                      ? 'All caught up'
                      : tab
                        ? 'No decisions yet'
                        : 'Start your first request'}
                </strong>
                <div className="mt-3">
                  <button
                    className="underline underline-offset-4"
                    onClick={() => (query ? search('') : show('new'))}
                  >
                    {query ? 'Clear search' : 'Create a request'}
                  </button>
                </div>
              </div>
            )}
          </section>
          <aside className="rounded-3xl p-7 bg-[#201f1c] text-white">
            <h3 className="!text-2xl">Your AI team</h3>
            <div className="grid grid-cols-3 gap-2 my-6">
              {agents.map(([label], i) => (
                <button
                  key={label}
                  aria-label={label}
                  aria-pressed={agent === i}
                  className={`rounded-xl ${i === agent ? 'bg-white/15' : ''}`}
                  onClick={() => choose(i)}
                >
                  <Mascot index={i} />
                </button>
              ))}
            </div>
            <strong>{agents[agent][0]}</strong>
            <p className="!text-stone-300 !text-sm mt-1">{agents[agent][2]}</p>
            <div className="mt-5">
              <Chat index={agent} key={agent} />
            </div>
          </aside>
        </div>
      </div>
      <dialog
        ref={modal}
        onCancel={(e) => {
          if (busy) e.preventDefault()
        }}
        onClose={() => open('')}
        aria-label="Buying request"
      >
        <div className="p-6 sm:p-9">
          <div className="flex justify-between mb-6 items-center">
            <small>Supplier simulation</small>
            <button disabled={busy} onClick={() => modal.current?.close()} aria-label="Close">
              <X />
            </button>
          </div>
          {id === 'new' && (
            <form
              className="space-y-6"
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                const item = {
                  product: product.trim(),
                  quantity: Number(data.get('quantity')),
                  paise: Math.round(Number(data.get('price')) * 100),
                }
                if (!item.product) return warn('Enter an item.')
                perform(async () => {
                  const next = sample
                    ? crypto.randomUUID()
                    : (await request({ action: 'buy', ...item })).id
                  setRows([{ ...item, id: next, status: 'Review' }, ...rows])
                  select(0)
                  search('')
                  open(next)
                })
              }}
            >
              <h3>New request</h3>
              <label className="field relative">
                What do you need?
                <input
                  className="pr-12!"
                  value={product}
                  onChange={(e) => fill(e.target.value)}
                  maxLength={90}
                  required
                  placeholder="Food-grade jars"
                />
                <Voice fill={fill} />
              </label>
              <div className="grid grid-cols-2 gap-4 pt-5">
                <label className="field">
                  Quantity
                  <input
                    name="quantity"
                    min={1}
                    max={1000000}
                    type="number"
                    required
                    placeholder="1,000"
                  />
                </label>
                <label className="field">
                  Max ₹ per unit
                  <input
                    name="price"
                    type="number"
                    step="0.01"
                    min="1"
                    max="1000000"
                    required
                    placeholder="15.00"
                  />
                </label>
              </div>
              <button className="btn orange w-full" disabled={busy}>
                {busy ? 'Saving…' : 'Compare offers'} <ArrowRight size={18} />
              </button>
            </form>
          )}
          {row && (
            <>
              <h3 className="break-words">{row.product}</h3>
              <p>
                {row.quantity} units · {money(row.paise)} max per unit
              </p>
              <div className="bg-white p-5 rounded-2xl my-5 space-y-4">
                {[
                  [
                    'Shree Packaging',
                    Math.round((row.paise * 154) / 150),
                    'Over budget after freight',
                  ],
                  ['JarWala', Math.round(row.paise * 0.98), 'Standard offer'],
                  ['PackPro', offer(row), 'Pooled · freight & GST included'],
                ].map(([label, price, note]) => (
                  <div className="flex justify-between gap-2" key={label}>
                    <div>
                      <b>{label}</b>
                      <div className="text-sm text-stone-500">{note}</div>
                    </div>
                    <strong>{money(Number(price))}</strong>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-semibold text-xl">
                PackPro total <span>{money(offer(row) * row.quantity)}</span>
              </div>
              <div className="text-emerald-800 font-medium mt-2">
                Savings vs. budget: {money(saving(row))}
              </div>
              <p className="!text-sm my-4">
                Example offers use fixed rates. No payment or order will be made.
              </p>
              <div className="mb-5">
                <Chat key={row.id} index={2} item={row} />
              </div>
              {row.status === 'Review' ? (
                <div className="flex gap-3">
                  <button
                    disabled={busy}
                    className="btn outlineBtn flex-1"
                    onClick={() => decide('Declined')}
                  >
                    Decline
                  </button>
                  <button
                    disabled={busy}
                    className="btn black flex-1"
                    onClick={() => decide('Approved')}
                  >
                    Approve <Check size={18} />
                  </button>
                </div>
              ) : (
                <button className="btn black w-full" onClick={() => modal.current?.close()}>
                  {row.status} · Done
                </button>
              )}
            </>
          )}
          {error && (
            <div role="alert" className="text-red-700 mt-3">
              {error}
            </div>
          )}
        </div>
      </dialog>
    </main>
  )
}
