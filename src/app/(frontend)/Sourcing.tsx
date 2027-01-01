'use client'
import { blank, chosen, total, stages, type Order } from '@/lib/procurement'
import { money } from './math'
export function download(name: string, body: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
export function summary(row: Order) {
  const { quotes } = row.ledger ?? blank()
  return (
    [...quotes]
      .sort((a, b) => total(a, row.quantity) - total(b, row.quantity))
      .map(
        (q) =>
          `${q.supplier} · ${q.reference}: ${money(total(q, row.quantity))} ready in ${q.days} days`,
      )
      .join('\n') ||
    'No replies recorded. Download the enquiry, send it yourself and enter replies to compare full costs.'
  )
}
export default function Sourcing({
  row,
  busy,
  save,
}: {
  row: Order
  busy: boolean
  save: (data: Record<string, unknown>) => void
}) {
  const { quotes, events } = row.ledger ?? blank(),
    accepted = chosen(row),
    budget = row.quantity * row.paise,
    stage = events.at(-1)?.label,
    next = stages[stages.findIndex((s) => s === stage) + 1]
  const description = `${row.quantity} units of ${row.product}`
  return (
    <div className="space-y-5 my-5 break-words">
      <div className="flex justify-between items-center">
        <b>Budget · {money(budget)}</b>
        <button
          className="chip"
          onClick={() =>
            download(
              'enquiry.txt',
              `Business enquiry · ${row.id}\nI am looking at ${description}. Please share price, extra charges, timing, minimum quantity and validity.\nPlease include your contact and reference. This enquiry is not a commitment.`,
            )
          }
        >
          Download enquiry
        </button>
      </div>
      {row.status === 'Review' && (
        <details key={quotes.length} open={!quotes.length}>
          <summary>Add partner reply</summary>
          <form
            className="grid grid-cols-2 gap-4 py-4"
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const cents = (k: string) => Math.round(Number(data.get(k)) * 100)
              save({
                action: 'quote',
                supplier: data.get('supplier'),
                reference: data.get('reference'),
                days: Number(data.get('days')),
                unit: cents('unit'),
                freight: cents('freight'),
                tax: cents('tax'),
              })
            }}
          >
            <label className="field">
              Customer, supplier or partner
              <input required name="supplier" maxLength={80} />
            </label>
            <label className="field">
              Reply reference
              <input required name="reference" maxLength={120} />
            </label>
            {[
              ['unit', 'Unit price ₹'],
              ['freight', 'Extra charges ₹'],
              ['tax', 'Total tax ₹'],
              ['days', 'Timing (days)'],
            ].map(([k, l]) => (
              <label key={k} className="field">
                {l}
                <input
                  type="number"
                  name={k}
                  required
                  min={k === 'unit' ? 0.01 : k === 'days' ? 1 : 0}
                  step={k === 'days' ? 1 : 0.01}
                  max={k === 'days' ? 730 : k === 'unit' ? 1000000 : 100000000}
                />
              </label>
            ))}
            <button className="btn black col-span-2" disabled={busy}>
              Record reply
            </button>
          </form>
        </details>
      )}
      {quotes.length > 0 && <b>Full cost · lowest first</b>}
      {quotes
        .map((q, i) => ({ q, i, cost: total(q, row.quantity) }))
        .sort((a, b) => a.cost - b.cost)
        .map(({ q, i, cost }) => (
          <article key={i} className="border-b border-current/15 py-4 space-y-2">
            <div className="flex justify-between gap-3">
              <b>{q.supplier}</b>
              <strong>{money(cost)}</strong>
            </div>
            <div className="text-sm">
              {q.reference} · {q.days} days
              <br />
              {money(q.unit)} each + {money(q.freight)} extra + {money(q.tax)} tax
            </div>
            <div>
              {money(Math.abs(budget - cost))} {cost > budget ? 'over' : 'under'} budget
            </div>
            {row.status === 'Review' && cost <= budget && (
              <button
                className="chip"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      `Approve ${q.supplier} for ${money(cost)}? This records your decision but does not send a message or make a payment.`,
                    )
                  )
                    save({ action: 'decide', status: 'Approved', choice: i })
                }}
              >
                Approve match
              </button>
            )}
            {accepted === q && <b>Selected</b>}
          </article>
        ))}
      {accepted && (
        <>
          <button
            className="btn black"
            onClick={() =>
              download(
                'agreement.txt',
                `Agreement draft · ${row.id}\nMatch: ${accepted.supplier}\nReference: ${accepted.reference}\n${description} at ${money(accepted.unit)} each\nExtra charges: ${money(accepted.freight)} · Tax: ${money(accepted.tax)}\nTotal: ${money(total(accepted, row.quantity))}\nTiming: ${accepted.days} days\nComplete contact, delivery and payment details before sending.`,
              )
            }
          >
            Download agreement draft
          </button>
          {next && next !== 'Approved' && (
            <form
              key={next}
              onSubmit={(e) => {
                e.preventDefault()
                save({
                  action: 'track',
                  stage: next,
                  note: new FormData(e.currentTarget).get('note'),
                })
              }}
            >
              <label className="field">
                {next === 'Ordered'
                  ? 'Agreement / invoice number'
                  : next === 'Dispatched'
                    ? 'Carrier and tracking reference'
                    : 'Receipt reference'}
                <input required name="note" maxLength={150} />
              </label>
              <button className="chip mt-3" disabled={busy}>
                Mark {next.toLowerCase()}
              </button>
            </form>
          )}
        </>
      )}
      <div className="text-sm">
        Business records only. Verify match details independently. Nothing is sent or charged here.
      </div>
      {events.map((e, i) => (
        <div className="text-sm" key={i}>
          <b>{e.label}</b> · {new Date(e.at).toLocaleString()}
          <br />
          {e.note}
        </div>
      ))}
      {row.status === 'Review' && (
        <button
          className="chip"
          disabled={busy}
          onClick={() => {
            if (confirm('Close this request without choosing a match?'))
              save({ action: 'decide', status: 'Declined' })
          }}
        >
          Decline request
        </button>
      )}
    </div>
  )
}
