import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, Check, Pencil } from "lucide-react";
import { Face, Header, team } from "./ui";
import { useAccount, type Profile } from "./store";
import Voice, { languages } from "./Voice";
import { DemoControls, AimQuestion } from "./Demo";
import { numericError, clarifyAim } from "./profile";
import "./forms.css";
const essentials: Record<string, Record<string, string>> = {
  "Service provider": {
    offer: "What service do you offer?",
    customers: "Who are your ideal customers?",
    need: "What do you need right now?",
  },
  Seller: {
    offer: "What products do you sell?",
    customers: "Who buys your products?",
    margin: "Target margin in %, if known",
    quantity: "Supply needed, if known (quantity)",
    unit: "Unit",
  },
  Manufacturer: {
    offer: "What do you make?",
    quantity: "Quantity",
    unit: "Unit",
    need: "Which inputs do you need?",
  },
  "Trader or distributor": {
    offer: "What do you trade?",
    quantity: "Quantity",
    unit: "Unit",
    ceiling: "Private price ceiling per unit in ₹, if known",
  },
  Marketplace: {
    offer: "Marketplace category",
    customers: "Who are the buyers?",
    sellers: "Who are the sellers?",
    fee: "Fee model, if known",
  },
  Creator: {
    offer: "What content or services do you offer?",
    customers: "Who is your audience?",
    need: "What do you need from brands or clients?",
  },
  Other: { offer: "What do you offer?", need: "What do you need?", customers: "Who is it for?" },
};
const aims = [
  "Find customers",
  "Find suppliers",
  "Sell more",
  "Buy better",
  "Save time",
  "Grow the business",
  "Other",
];
const questions = [
  "Let’s meet.",
  "What kind of business do you run?",
  "What’s your main aim?",
  "Tell us about your business.",
  "A few details about your work.",
  "Let’s connect both sides.",
  "Did we get this right?",
  "Your team is getting ready.",
];
const hints = [
  "Choose your voice language and tell Kito what to call you.",
  "Choose all that fit. Start with your main activity.",
  "Choose one to start. You can change it later.",
  "Speak or type in your own words.",
  "Share what you know. You can leave unknown details blank.",
  "Check the details you gave us. Add an offer or a need to start.",
  "From you · Your team only remembers what you share.",
  "",
];
const statuses = [
  "Setting your aim",
  "Reading your story",
  "Checking your audience",
  "Mapping offer and need",
  "Checking your limits",
  "Setting up records",
];
const labels: Record<string, string> = {
  name: "Name",
  language: "Language",
  roles: "Business type",
  aim: "Aim",
  offer: "Supply",
  need: "Demand",
  customers: "Customers",
  location: "Location",
  search: "Search area",
  quantity: "Quantity",
  unit: "Unit",
  price: "Unit price (₹)",
  margin: "Private margin (%)",
  ceiling: "Private ceiling (₹)",
  sellers: "Sellers",
  fee: "Fee model",
  story: "Business story",
  otherRole: "Other business",
};
const steps: Record<string, number> = {
  name: 0,
  language: 0,
  roles: 1,
  aim: 2,
  story: 3,
  offer: 5,
  need: 5,
  customers: 5,
  search: 5,
  otherRole: 1,
  otherAim: 2,
};
export function Memory({ profile, edit }: { profile: Profile; edit?: (n: number) => void }) {
  const values: Record<string, string> = {
    ...profile.fields,
    roles: profile.roles.join(", "),
    aim: profile.aim === "Other" ? profile.fields.otherAim : profile.aim,
  };
  return (
    <dl className="memory">
      {Object.keys(labels)
        .filter((k, i) => i < 9 || values[k])
        .map((k) => (
          <div key={k}>
            <dt>{labels[k]}</dt>
            <dd>{values[k] || "Not told yet"}</dd>
            {edit && (
              <button
                type="button"
                className="icon"
                aria-label={"Edit " + labels[k]}
                onClick={() => edit(steps[k] ?? 4)}
              >
                <Pencil size={15} />
              </button>
            )}
          </div>
        ))}
    </dl>
  );
}
function roleFields(roles: string[]) {
  const fields: Record<string, string> = {};
  for (const r of roles)
    for (const [key, label] of Object.entries(essentials[r])) fields[key] ??= label;
  return { ...fields, location: "Where is your business based?" };
}
export default function Onboarding() {
  const { data, email, update } = useAccount(),
    nav = useNavigate();
  const [n, step] = useState(data.profile ? 6 : 0),
    [direction, setDirection] = useState("forward"),
    [error, show] = useState(""),
    [busy, voice] = useState(false);
  const [roles, choose] = useState(data.profile?.roles || []),
    [aim, focus] = useState(data.profile?.aim || "");
  const [fields, set] = useState<Record<string, string>>(data.profile?.fields || {});
  const [confirmedAim, confirm] = useState(data.profile?.confirmedAim || false),
    [example, demo] = useState(data.profile?.example || false);
  const profile = { roles, aim, fields, confirmedAim, example };
  function reset() {
    set({});
    choose([]);
    focus("");
    confirm(false);
    demo(false);
    go(0);
  }
  function loadExample() {
    set({
      language: "English",
      name: "Meera",
      offer: "fresh bread and cakes",
      need: "cake boxes",
      quantity: "30",
      unit: "boxes",
      customers: "Canteens",
      location: "Pune",
      search: "Remote",
      story: "I run a bakery and need boxes for my cakes.",
    });
    choose(["Seller"]);
    focus("Find customers");
    confirm(false);
    demo(true);
    go(1);
  }
  useEffect(() => {
    if (n === 7) {
      const id = setTimeout(() => nav("/workspace", { replace: true }), 2400);
      return () => clearTimeout(id);
    }
  }, [n, nav]);
  function go(i: number) {
    setDirection(i < n ? "back" : "forward");
    voice(false);
    show("");
    step(i);
  }
  function change(k: string, v: string) {
    show("");
    if (k === "need") confirm(false);
    set((s) => ({ ...s, [k]: v }));
  }
  function field(k: string, label: string, placeholder = "", required = false) {
    return (
      <label key={k}>
        {label}
        {required ? " *" : ""}
        <input
          value={fields[k] || ""}
          aria-required={required}
          name={k}
          maxLength={k === "name" ? 64 : 300}
          inputMode={
            ["ceiling", "margin", "price"].includes(k)
              ? "decimal"
              : k === "quantity"
                ? "numeric"
                : "text"
          }
          placeholder={placeholder}
          onChange={(e) => change(k, e.target.value)}
        />
      </label>
    );
  }
  function next() {
    if (busy) return show("Finish or cancel voice input first.");
    if (n === 0 && !fields.language) return show("Choose your preferred language.");
    if (n === 0 && !fields.name?.trim()) return show("Enter your name.");
    if (n === 1 && !roles.length) return show("Choose a business type.");
    if (n === 1 && roles.includes("Other") && !fields.otherRole?.trim())
      return show("Tell us your business type.");
    if (n === 2 && !aim) return show("Choose your main aim.");
    if (n === 2 && aim === "Other" && !fields.otherAim?.trim())
      return show("Tell us your main aim.");
    if (n === 4 && numericError(fields)) return show(numericError(fields));
    if (n === 6 && numericError(fields)) {
      go(4);
      return show(numericError(fields));
    }
    if (n === 6 && clarifyAim(profile)) return show("Choose customers or suppliers first.");
    if (n === 5 && !fields.offer?.trim() && !fields.need?.trim())
      return show("Tell us what you can supply or what you need.");
    const keep = [
      "name",
      "language",
      "story",
      "price",
      "offer",
      "need",
      "customers",
      "search",
      ...Object.keys(roleFields(roles)),
    ];
    if (roles.includes("Other")) keep.push("otherRole");
    if (aim === "Other") keep.push("otherAim");
    const clean = Object.fromEntries(
      Object.entries(fields)
        .filter(([k]) => keep.includes(k))
        .map(([k, v]) => [k, v.trim()]),
    );
    set(clean);
    if (n === 6)
      update({
        profile: { ...profile, fields: clean },
        ...(data.profile ? {} : { dismissed: [], searched: [] }),
      });
    go(n + 1);
  }
  return (
    <div className="setup">
      <Header compact />
      <form
        className="setupFrame"
        onSubmit={(e) => {
          e.preventDefault();
          if (n < 7) next();
        }}
        noValidate
      >
        <div className="progress">
          <div className="between">
            {n < 7 ? <DemoControls setup reset={reset} /> : <span>Team setup</span>}
            {example && <b>Example · Bakery</b>}
            <span>Step {n + 1} of 8</span>
          </div>
          <div>
            <i style={{ width: `${(n + 1) * 12.5}%` }} />
          </div>
        </div>
        <div
          className={"question stack" + (n === 3 ? " storyStep" : "")}
          key={n}
          data-direction={direction}
        >
          {n < 7 && (
            <div className="row">
              <Face name="Kito" size={47} />
              <b>Kito</b>
              <small>Team lead</small>
            </div>
          )}
          <div>
            <h1>
              {questions[n]}
              {(n === 1 || n === 2) && " *"}
            </h1>
            <p>{hints[n]}</p>
          </div>
          {n === 0 && (
            <>
              <label>
                Preferred language *
                <select
                  aria-required
                  value={fields.language || ""}
                  onChange={(e) => change("language", e.target.value)}
                >
                  <option value="">Choose a language</option>
                  {Object.keys(languages).map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              {field("name", "Your name", "Enter your name", true)}
              <small>
                {email
                  ? "Signed in as " + email + "."
                  : "Guest mode · Your work stays in this tab until you close it."}{" "}
                The interface is in English.
              </small>
              {!email && !data.profile && (
                <button type="button" className="link self-start" onClick={loadExample}>
                  Try a bakery example
                </button>
              )}
            </>
          )}
          {n === 1 && (
            <>
              <div className="choices">
                {Object.keys(essentials).map((r) => (
                  <button
                    type="button"
                    key={r}
                    aria-pressed={roles.includes(r)}
                    onClick={() => {
                      choose(roles.includes(r) ? roles.filter((i) => i !== r) : [...roles, r]);
                      show("");
                    }}
                  >
                    {roles.includes(r) && <Check size={16} />}
                    {r}
                  </button>
                ))}
              </div>
              {roles.includes("Other") && field("otherRole", "Your business type", "", true)}
            </>
          )}
          {n === 2 && (
            <>
              <div className="choices">
                {aims.map((a) => (
                  <button
                    type="button"
                    aria-pressed={a === aim}
                    key={a}
                    onClick={() => {
                      focus(a);
                      confirm(false);
                      show("");
                    }}
                  >
                    {aim === a && <Check size={16} />}
                    {a}
                  </button>
                ))}
              </div>
              {aim === "Other" && field("otherAim", "Your aim", "", true)}
            </>
          )}
          {n === 3 && (
            <div className="story">
              <textarea
                aria-label="Business story"
                value={fields.story || ""}
                maxLength={5000}
                readOnly={busy}
                onChange={(e) => change("story", e.target.value)}
                placeholder="For example, I make school uniforms and want to reach more parents…"
              />
              <div className="row">
                <Voice
                  story
                  language={fields.language}
                  numberKeys={["quantity", "ceiling", "price"].filter(
                    (k) => k === "price" || k in roleFields(roles),
                  )}
                  onBusy={voice}
                  onText={(t, nums) =>
                    set((prev) => ({ ...prev, ...nums, story: `${prev.story || ""} ${t}`.trim() }))
                  }
                />
                <small>
                  Audio stays on this device.
                  <br />
                  TinyASR · {fields.language} · ~35 MB first use
                </small>
              </div>
            </div>
          )}
          {n === 4 && (
            <div className="essentials">
              {Object.entries(roleFields(roles)).map(([key, label]) =>
                field(key, label, key === "unit" ? "e.g. metres" : ""),
              )}
              {fields.price && field("price", "Unit price in ₹")}{" "}
              {roles.includes("Trader or distributor") && (
                <small>Your ceiling is private. It is never shared with the other side.</small>
              )}
            </div>
          )}
          {n === 5 && (
            <div className="essentials">
              {field("offer", "What can you supply?")}
              {field("need", "What do you need?")}
              {field("customers", "Who are your potential customers?")}
              {field("search", "Where should the team search?")}
            </div>
          )}
          {n === 6 && (
            <>
              {clarifyAim(profile) && (
                <AimQuestion
                  select={(a) => {
                    focus(a);
                    confirm(true);
                    show("");
                  }}
                />
              )}
              <Memory profile={profile} edit={go} />
              {fields.ceiling && (
                <small>Your ceiling is private. It is never shared with the other side.</small>
              )}
            </>
          )}
          {n === 7 &&
            team.map((name, i) => (
              <div className="row arriving" style={{ animationDelay: `${i * 0.19}s` }} key={name}>
                <Face name={name} size={42} />
                <b>{name}</b>
                <small>{statuses[i]}</small>
              </div>
            ))}
        </div>
        {n < 7 && (
          <div className="nextBar">
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="between">
              <button type="button" className="row" onClick={() => (n ? go(n - 1) : nav("/"))}>
                <ArrowLeft size={18} /> {n ? "Back" : "Back to home"}
              </button>
              <button type="submit" className="btn primary">
                {n === 6 ? "Enter workspace" : "Next"}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
