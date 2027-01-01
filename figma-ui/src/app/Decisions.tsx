import { useState } from "react";
import { Link } from "react-router";
import { Bookmark, Check, ClipboardCheck, NotebookText, ShieldAlert, X } from "lucide-react";
import { Face, Modal } from "./ui";
import {
  draft,
  empty,
  matches,
  quotation,
  unsafe,
  work,
  decideWork,
  ledger,
  missingDetails,
  type Match,
} from "./business";
import { useAccount, type Side, type Work } from "./store";
export function Quote({ close, finish }: { close: () => void; finish: (w: Work) => void }) {
  const { data } = useAccount();
  const [values, set] = useState<Record<string, string>>({}),
    [error, fail] = useState("");
  const labels = {
    party: "Recipient",
    description: "Item or service",
    quantity: "Quantity",
    price: "Price per unit (₹)",
    fees: "Total fees and taxes (₹)",
    validity: "Valid until",
  };
  const totals = quotation(values.quantity, values.price, values.fees);
  function prepare() {
    if (!Object.keys(labels).every((k) => values[k]?.trim()))
      return fail("Fill in every field. Enter 0 if there are no fees.");
    if (!totals)
      return fail(
        "Enter a whole quantity and a positive unit price. Use up to two decimal places for money.",
      );
    const note = `Hello! Here is my quotation for ${values.description}, valid until ${values.validity}. Please let me know if you have any questions.`;
    const reason = unsafe(note, data.profile!, true);
    if (reason) return fail("Aster: " + reason);
    finish({ ...work("Quotation", "Pico", values.party, note), ...totals });
  }
  return (
    <Modal title="Prepare a quotation" close={close}>
      <small>
        Draft only · Pico writes the message and Tally checks the numbers. Include all fees, or
        enter 0 if there are none.
      </small>
      <div className="essentials">
        {Object.entries(labels).map(([k, label]) => (
          <label key={k}>
            {label} *
            <input
              value={values[k] || ""}
              inputMode={["quantity", "price", "fees"].includes(k) ? "decimal" : "text"}
              onChange={(e) => {
                fail("");
                set({ ...values, [k]: e.target.value });
              }}
            />
          </label>
        ))}
      </div>
      {totals && <Breakdown text={totals.breakdown} />}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button onClick={prepare} className="btn primary">
        Save for review
      </button>
    </Modal>
  );
}
function Breakdown({ text }: { text: string }) {
  return (
    <div>
      <div className="row">
        <Face name="Tally" size={26} />
        Tally · Money check
      </div>
      <p className="whitespace-pre-line">{text}</p>
    </div>
  );
}
export function Review({
  item,
  close,
  finish,
}: {
  item: Work;
  close: () => void;
  finish: (w: Work) => void;
}) {
  const { data } = useAccount(),
    [text, set] = useState(item.note);
  const reason = unsafe(text, data.profile!, true);
  return (
    <Modal title={`Draft for ${item.party}`} close={close}>
      <div className="row">
        <Face name="Pico" />
        Pico · Draft only
      </div>
      <textarea
        aria-label="Edit draft"
        value={text}
        onChange={(e) => set(e.target.value)}
        rows={6}
      />
      {item.breakdown && <Breakdown text={item.breakdown} />}
      <small>No message will be sent. Review your decision in Approvals.</small>
      {reason && <p className="error">Aster: {reason}</p>}
      <button
        disabled={!!reason || !text.trim()}
        className="btn primary"
        onClick={() => finish({ ...item, note: text.trim() })}
      >
        Save for review
      </button>
    </Modal>
  );
}
export function Matches({
  side,
  change,
  ask,
  create,
}: {
  side: Side;
  change: (s: Side) => void;
  ask: (m: Match) => void;
  create: (item: Work) => void;
}) {
  const { data, update } = useAccount(),
    list = matches(data, side),
    [savedOnly, filter] = useState(false);
  const saved = (name: string) => data.work.some((w) => w.type === "Match" && w.party === name);
  const visible = list.filter((m) => !savedOnly || saved(m.name));
  function save(m: Match) {
    const item = work("Match", m.agent, m.name, `${m.description} · Saved for later`, true);
    item.status = "Approved";
    update({ work: [item, ...data.work] });
  }
  return (
    <div className="sheet">
      <h1>Matches</h1>
      <p>Two sides of your business, matched by your team.</p>
      <div className="choices tabs">
        {(["Customers", "Suppliers"] as Side[]).map((s) => (
          <button key={s} aria-pressed={s === side} onClick={() => change(s)}>
            {s}
          </button>
        ))}
        <button
          aria-label="Show saved matches only"
          aria-pressed={savedOnly}
          onClick={() => filter(!savedOnly)}
        >
          <Bookmark size={16} />
          Saved
        </button>
      </div>
      {!!data.dismissed.length && (
        <button className="link" onClick={() => update({ dismissed: [] })}>
          Restore dismissed matches ({data.dismissed.length})
        </button>
      )}
      {visible.map((m) => {
        const waiting = data.work.find((w) => w.status === "Waiting" && w.party === m.name);
        return (
          <article className="workCard" key={m.name}>
            <div className="between">
              <div className="row">
                <Face name={m.agent} size={32} />
                {m.agent}
              </div>
              <small>Simulated</small>
            </div>
            <h3>{m.name}</h3>
            <p>
              {side === "Customers" ? "Needs" : "Offers"} · {m.description}
            </p>
            <small>Why it fits: {m.why}</small>
            <small>
              Partial profile · Confirm location and availability
              {m.price
                ? ` · Sample price ${m.price} per ${m.unit || "unit"} · Minimum ${m.minimum}`
                : " · Price unknown"}
            </small>
            <div className="tools row">
              {waiting ? (
                <Link to="/workspace/approvals" className="btn primary">
                  Review draft
                </Link>
              ) : (
                <button
                  className="btn primary"
                  onClick={() => create(draft(data.profile!, side, m.name, false, true))}
                >
                  Draft message
                </button>
              )}
              <button onClick={() => ask(m)}>Ask Kito</button>
              {saved(m.name) ? (
                <Link to="/workspace/records" className="row">
                  <Check size={16} />
                  Saved
                </Link>
              ) : (
                <button onClick={() => save(m)}>Save</button>
              )}
              <button onClick={() => update({ dismissed: [...data.dismissed, m.name] })}>
                Dismiss
              </button>
            </div>
          </article>
        );
      })}
      {!visible.length && (
        <div className="empty stack">
          <Face name="Echo" size={60} />
          <p>{savedOnly ? "No saved matches on this side." : empty}</p>
          {!savedOnly && (
            <>
              <small>{missingDetails(data.profile!, side)}</small>
              <Link className="link" to="/onboarding">
                Update business details
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
export function Approvals({ review }: { review: (item: Work) => void }) {
  const { data, update } = useAccount(),
    waiting = data.work.filter((w) => w.status === "Waiting"),
    blocked = data.work.filter((w) => w.status === "Blocked");
  const [decision, notify] = useState("");
  function decide(item: Work, status: "Approved" | "Rejected") {
    if (
      item.status !== "Waiting" ||
      (status === "Approved" && unsafe(item.note, data.profile!, true))
    )
      return;
    update({
      work: [decideWork(item, status, data.profile!), ...data.work.filter((w) => w.id !== item.id)],
    });
    notify(`${status} · ${item.party}.`);
  }
  return (
    <div className="sheet">
      <h1>Approvals</h1>
      <p>Decisions that need your yes.</p>
      {decision && (
        <p className="notice" role="status">
          {decision}{" "}
          {decision.startsWith("Approved") ? (
            <Link className="link" to="/workspace/records">
              View records
            </Link>
          ) : (
            "Nothing sent or added to Records."
          )}
        </p>
      )}
      {waiting.map((w) => {
        const why = unsafe(w.note, data.profile!, true);
        return (
          <article className="workCard" key={w.id}>
            <div className="between">
              <div className="row">
                <Face name={w.agent} size={32} />
                {w.agent}
              </div>
              <small>{w.simulated && "Simulated · "}Draft only</small>
            </div>
            <h3>
              Approve{" "}
              {w.type === "Follow-up"
                ? "follow-up"
                : w.type === "Quotation"
                  ? "quotation"
                  : "message"}{" "}
              for {w.party}?
            </h3>
            <blockquote>{w.note}</blockquote>
            <p>
              <b>Amount:</b> {w.amount || "Not agreed"} · No payment
            </p>
            {w.breakdown && <Breakdown text={w.breakdown} />}
            <small>
              Approve to save this draft in Records. Reject to close it without a record. Neither
              action sends a message or places an order.
            </small>
            {why && <p className="error">Aster blocked this draft: {why}</p>}
            <div className="tools row">
              <button
                className="btn primary"
                disabled={!!why}
                onClick={() => decide(w, "Approved")}
              >
                <Check size={17} />
                Approve
              </button>
              <button className="row" onClick={() => decide(w, "Rejected")}>
                <X size={17} />
                Reject
              </button>
              <button onClick={() => review(w)}>Edit draft</button>
            </div>
          </article>
        );
      })}
      {blocked.map((w) => (
        <article className="workCard blocked" key={w.id}>
          <div className="row">
            <Face name="Aster" size={36} />
            <b>Aster · Blocked{w.simulated ? " · Simulated" : ""}</b>
          </div>
          <h3>{w.party}</h3>
          <p>{w.reason}</p>
          <blockquote>{w.note}</blockquote>
          <small>
            This cannot be approved. Ask for corrected terms before considering a new draft.
          </small>
        </article>
      ))}
      {!waiting.length && !blocked.length && (
        <div className="empty stack">
          <ClipboardCheck size={32} />
          <p>Nothing needs your yes right now.</p>
          <Link className="link" to="/workspace/matches">
            Browse matches
          </Link>
        </div>
      )}
    </div>
  );
}
export function Records({ review }: { review: (item: Work) => void }) {
  const { data } = useAccount(),
    records = ledger(data.work);
  return (
    <div className="sheet ledger">
      <h1>Records</h1>
      <p>
        {records.filter((w) => w.status === "Approved").length} approved ·{" "}
        {data.work.filter((w) => w.status === "Waiting").length} pending
      </p>
      {!records.length && (
        <div className="empty stack">
          <NotebookText size={32} />
          <p>Approved work will appear here.</p>
        </div>
      )}
      {records.map((w) => (
        <article key={w.id} className="ledgerRow">
          <div>
            <small>
              {new Date(w.date).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </small>
            <div className="row">
              <Face name={w.agent} size={27} />
              {w.agent}
            </div>
          </div>
          <div>
            <b>{w.party}</b>
            <small>
              {w.type}
              {w.simulated ? " · Simulated" : ""}
              {w.amount && " · " + w.amount}
            </small>
            <p>{w.note}</p>
            {w.breakdown && <Breakdown text={w.breakdown} />}
            {w.reason && (
              <p className="error">
                <ShieldAlert size={16} />
                {w.reason}
              </p>
            )}
            {w.status === "Approved" && w.type === "Draft" && (
              <button
                className="link"
                onClick={() =>
                  review(draft(data.profile!, w.side || "Customers", w.party, true, w.simulated))
                }
              >
                Draft follow-up
              </button>
            )}
          </div>
          <b className={w.status === "Approved" ? "green" : "error"}>{w.status}</b>
        </article>
      ))}
    </div>
  );
}
