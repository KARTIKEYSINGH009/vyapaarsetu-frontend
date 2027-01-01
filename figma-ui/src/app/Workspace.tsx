import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  FilePlus2,
  Handshake,
  Menu,
  MessageSquarePlus,
  PanelRight,
  Paperclip,
  PenLine,
  Search,
  Store,
  Users,
  Globe,
  PlugZap,
  X,
} from "lucide-react";
import { agents, Brand, Face, Modal, team, Theme, type Agent } from "./ui";
import { useAccount, type Chat, type Message, type Side, type Work } from "./store";
import { DemoControls, AimQuestion } from "./Demo";
import { greeting, clarifyAim } from "./profile";
import { request } from "./api";
import { Memory } from "./Onboarding";
import { Approvals, Matches, Records, Review, Quote } from "./Decisions";
import { localIntent } from "./intent";
import { respond, type Match, type Result } from "./business";
import Voice from "./Voice";
import "./workspace.css";
const links = [
  ["Matches", Handshake],
  ["Approvals", ClipboardCheck],
  ["Records", BookOpen],
  ["Browser", Globe],
  ["Services", PlugZap],
] as const;
const tasks = [
  "Draft a customer message",
  "Draft a supplier enquiry",
  "Prepare a follow-up",
  "Prepare a quotation",
  "Review today’s work",
  "Compare prices",
  "Check my margin",
  "Check a deal for safety",
  "Check for pooling",
];
export default function Workspace() {
  const { data, update, email, exit } = useAccount(),
    { section } = useParams(),
    nav = useNavigate(),
    [params] = useSearchParams();
  const [drawer, open] = useState(false),
    [details, panel] = useState(false),
    [modal, show] = useState(""),
    [review, setReview] = useState<Work>(),
    [query, filter] = useState("");
  const [text, set] = useState(""),
    [busy, voice] = useState(false),
    [error, report] = useState("");
  const agent = team.find((name) => name === params.get("agent")) ?? "Kito";
  const chat = data.chats.find((c) => c.id === params.get("chat")),
    selected = chat?.agent || agent;
  const [thinking, think] = useState(false),
    [jobError, setJobError] = useState("");
  const turn = useRef(0);
  const composer = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null),
    scroll = useRef<HTMLDivElement>(null);
  const waiting = data.work.filter((w) => w.status === "Waiting").length;
  const side: Side = params.get("side") === "Suppliers" ? "Suppliers" : "Customers";
  useEffect(() => {
    turn.current++;
    think(false);
    if (scroll.current) scroll.current.scrollTop = chat ? scroll.current.scrollHeight : 0;
    open(false);
    panel(false);
    voice(false);
    report("");
    return () => {
      turn.current++;
    };
  }, [section, chat, selected]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        panel(false);
        open(false);
      }
    }
    const desktop = matchMedia("(min-width:921px)");
    const closeDrawer = () => open(false);
    desktop.addEventListener("change", closeDrawer);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      desktop.removeEventListener("change", closeDrawer);
    };
  }, []);
  // Reset and logout have their own destinations. Only redirect a direct
  // workspace visit with no business, not an in-progress account exit.
  const enteredWithProfile = useRef(Boolean(data.profile));
  if (!data.profile)
    return enteredWithProfile.current ? null : <Navigate to="/onboarding" replace />;
  if (section && !links.some(([s]) => s.toLowerCase() === section))
    return <Navigate to="/workspace" replace />;
  const profile = data.profile,
    f = profile.fields;
  const clarify = clarifyAim(profile);
  async function retry(id: string) {
    setJobError("");
    try {
      const result = await request("jobs/" + encodeURIComponent(id) + "/retry", {});
      if (result?.job?.id !== id) throw Error();
      update({ jobs: data.jobs?.map((j) => (j.id === id ? result.job : j)) });
    } catch {
      setJobError("The job could not restart. Please try again.");
    }
  }
  function goChat(c?: Chat, who: Agent = "Kito") {
    turn.current++;
    think(false);
    set("");
    report("");
    show("");
    open(false);
    nav("/workspace" + (c ? "?chat=" + c.id : who === "Kito" ? "" : "?agent=" + who));
    requestAnimationFrame(() => composer.current?.focus());
  }
  async function send(input: string, result?: Result) {
    const value = input.trim();
    if (!value || (busy && !section) || thinking) return;
    let r = result || respond(data, value, selected, chat);
    if (r.unclear && "LanguageModel" in window) {
      const id = ++turn.current;
      think(true);
      const intent = await localIntent(value);
      if (turn.current !== id) return;
      think(false);
      if (intent) r = respond(data, intent, selected, chat);
    }
    const id = chat?.id || crypto.randomUUID();
    const next: Chat = {
      id,
      agent: result ? "Kito" : selected,
      messages: [...(chat?.messages || []), { text: value }, ...r.messages],
    };
    const work = r.work ? [r.work, ...data.work] : data.work;
    update({
      work,
      chats: [next, ...data.chats.filter((c) => c.id !== id)],
      searched: r.messages.some((m) => m.action === "both")
        ? ["Customers", "Suppliers"]
        : r.side
          ? [...new Set([...data.searched, r.side])]
          : data.searched,
    });
    goChat(next);
  }
  function ask(m: Match) {
    send(`Why does ${m.name} fit?`, {
      messages: [
        {
          agent: "Kito",
          text: `${m.agent} found ${m.name}, a simulated ${m.side === "Customers" ? "customer" : "supplier"}. ${m.description}. ${m.why}. Confirm terms and delivery before moving ahead.`,
          side: m.side,
        },
      ],
    });
  }
  function chooseSide(s: Side) {
    nav("/workspace/matches?side=" + s);
    update({ searched: [...new Set([...data.searched, s])] });
  }
  function finish(item: Work) {
    show("");
    update({ work: [item, ...data.work.filter((w) => w.id !== item.id)] });
    setReview(undefined);
    nav("/workspace/approvals");
  }
  function present(m: string) {
    if (busy && m === "New request") {
      report("Finish or cancel voice input before starting a new request.");
      open(false);
      return;
    }
    show(m);
    open(false);
    filter("");
  }
  async function logout(erase: boolean) {
    try {
      await exit(erase);
      nav("/", { replace: true });
    } catch {
      report("Could not log out. Check your connection and retry.");
    }
  }
  async function attach(input: File) {
    if (input.size > 12000 || !/\.(txt|csv|md)$/i.test(input.name))
      return report("Attach a text or CSV file smaller than 12 KB.");
    try {
      const content = await input.text();
      if (!content.trim()) return report("This file is empty.");
      set((t) => `${t}\n${content}`.trim());
      report("File text added. Check it before sending to your team.");
    } catch {
      report("Could not read the file. Paste the text instead.");
    }
  }
  const recent = (list: Chat[]) =>
    list.map((c) => (
      <button
        key={c.id}
        className={"recent " + (chat === c ? "chosen" : "")}
        onClick={() => goChat(c)}
      >
        {c.messages[0]?.text}
      </button>
    ));
  const results = data.chats.filter((c) =>
    c.messages.some((m) => m.text.toLowerCase().includes(query.toLowerCase())),
  );
  const action = (m: Message) =>
    m.action === "quote" ? (
      <button className="link" onClick={() => present("Quotation")}>
        Enter quote details
      </button>
    ) : m.action === "both" ? (
      <div className="row">
        <button className="link" onClick={() => chooseSide("Customers")}>
          Customers
        </button>
        <button className="link" onClick={() => chooseSide("Suppliers")}>
          Suppliers
        </button>
      </div>
    ) : m.side ? (
      <Link to={"/workspace/matches?side=" + m.side} className="link row">
        View {m.side.toLowerCase()} <ArrowUpRight size={16} />
      </Link>
    ) : m.action ? (
      <Link
        className="link row"
        to={
          m.action === "review" || m.action === "blocked"
            ? "/workspace/approvals"
            : m.action === "record"
              ? "/workspace/records"
              : "/onboarding"
        }
      >
        {m.action === "blocked"
          ? "View blocked decision"
          : m.action === "review"
            ? "Review approvals"
            : m.action === "record"
              ? "View records"
              : "Edit business memory"}{" "}
        <ArrowUpRight size={16} />
      </Link>
    ) : null;
  return (
    <main className="workspace">
      {drawer && <button aria-label="Close menu" className="scrim" onClick={() => open(false)} />}
      <aside className={"sidebar " + (drawer ? "drawer" : "")}>
        <div className="between">
          <Brand />
          <button className="icon mobileOnly" aria-label="Close menu" onClick={() => open(false)}>
            <X />
          </button>
        </div>
        <div className="sideScroll" aria-label="Workspace navigation" role="navigation">
          <button className="newChat" onClick={() => goChat()}>
            <MessageSquarePlus />
            New chat
          </button>
          <button onClick={() => present("New request")}>
            <FilePlus2 />
            New request
          </button>
          <small>Your team</small>
          {team.map((a) => (
            <button
              key={a}
              onClick={() => goChat(undefined, a)}
              className={!section && selected === a ? "chosen" : ""}
            >
              <Face name={a} size={29} />
              {a}
            </button>
          ))}
          <div className="sideLine" />
          {links.map(([name, Icon]) => (
            <NavLink key={name} to={"/workspace/" + name.toLowerCase()} onClick={() => open(false)}>
              <Icon />
              {name}
              {name === "Approvals" && waiting > 0 && <span>{waiting}</span>}
            </NavLink>
          ))}
          <div className="sideLine" />
          <button onClick={() => present("Search chats")}>
            <Search />
            Search chats
          </button>
          <small>Recent chats</small>
          {recent(data.chats.slice(0, 6))}
          {!data.chats.length && <p>Your chats will appear here.</p>}
        </div>
        <div className="sideBottom">
          <Theme label />
          <button
            aria-label={"Account: " + f.name}
            className="row account"
            onClick={() => present("Account")}
          >
            <span>{f.name[0]}</span>
            <b>{f.name}</b>
            <ChevronDown size={16} />
          </button>
        </div>
      </aside>
      <div className="centre" inert={drawer}>
        <div className="workTop between">
          <div className="row">
            <button className="icon mobileOnly" aria-label="Open menu" onClick={() => open(true)}>
              <Menu size={21} />
            </button>
            {section ? (
              <Link className="row" to="/workspace">
                <Face name="Kito" size={32} />
                Team chat
              </Link>
            ) : (
              <button className="row" onClick={() => present("Choose your agent")}>
                <Face name={selected} size={36} />
                {selected}
                <small>{agents[selected][0]}</small>
                <ChevronDown size={15} />
              </button>
            )}
          </div>
          <div className="row">
            <div className="mobileOnly">
              <Theme />
            </div>
            <button
              className="row detailBtn"
              onClick={() => panel(!details)}
              aria-label="Business details"
              aria-expanded={details}
            >
              <PanelRight size={19} />
              <span>Details</span>
            </button>
          </div>
        </div>
        <div className="workScroll" ref={scroll} key={section || "chat"}>
          {section === "matches" ? (
            <Matches side={side} change={chooseSide} ask={ask} create={finish} />
          ) : section === "approvals" ? (
            <Approvals review={setReview} />
          ) : section === "records" ? (
            <Records review={setReview} />
          ) : section === "browser" ? (
            <div className="sheet stack">
              <h2>Agent browser</h2>
              <p className="notice" role="status">Live browsing is not connected yet. No website has been visited for you.</p>
              <article className="workCard stack">
                <div className="row"><Face name="Echo" size={36} /><b>Echo · Research plan</b></div>
                <p>Ask Echo to find customers or suppliers in chat. When browsing is connected, sites visited, evidence and draft findings will appear here before anything external happens.</p>
                <small>External actions stay blocked until you approve them in Approvals.</small>
                <div className="tools row"><button className="btn primary" onClick={() => send("Find customers")}>Ask Echo in chat</button><Link className="row" to="/workspace/approvals">View approvals <ArrowUpRight size={16} /></Link></div>
              </article>
            </div>
          ) : section === "services" ? (
            <div className="sheet stack">
              <h2>Services</h2>
              {[
                ["Business chat", email ? "Connected to your account workspace" : "Guest demo · this tab only"],
                ["Agent browser", "Not connected"],
                ["Voice · TinyASR", "Connected on this device"],
                ["WhatsApp", "Draft only · nothing sends without approval"],
                ["Email", "Not connected"],
                ["Payments", "Human only · agents never pay"],
              ].map(([name, status]) => (
                <article className="workCard between" key={name}><b>{name}</b><span>{status}</span></article>
              ))}
              <small>Simulated matches today. Nothing sends or spends without your approval.</small>
            </div>
          ) : !chat ? (
            <div className="greeting" key={selected}>
              <Face name={selected} size={76} />
              <h1>Hello, {f.name}.</h1>
              {profile.example && <small>Example · Bakery</small>}
              {clarify ? (
                <AimQuestion
                  select={(aim) => update({ profile: { ...profile, aim, confirmedAim: true } })}
                />
              ) : (
                <p>
                  {selected === "Kito"
                    ? greeting(profile)
                    : agents[selected][2] + " What would you like to work on?"}
                </p>
              )}
              <div className="choices">
                <button onClick={() => send("Find customers")}>
                  <Users />
                  Find customers
                </button>
                <button onClick={() => send("Find suppliers")}>
                  <Store />
                  Find suppliers
                </button>
                <button onClick={() => present("New request")}>
                  <PenLine />
                  Do a business task
                </button>
              </div>
            </div>
          ) : (
            <div className="conversation stack" aria-live="polite" key={chat.id}>
              {chat.messages.map((m, i) =>
                m.agent ? (
                  <div className="reply" key={i}>
                    <Face name={m.agent} size={36} />
                    <div>
                      <b>{m.agent}</b>
                      <p>{m.text}</p>
                      {m.draft && <blockquote>{m.draft}</blockquote>}
                      {action(m)}
                    </div>
                  </div>
                ) : (
                  <div className="bubble" key={i}>
                    {m.text}
                  </div>
                ),
              )}
            </div>
          )}
        </div>
        {!section && (
          <div className="composeWrap">
            <div className="composer">
              <textarea
                ref={composer}
                aria-label="Message your team"
                rows={2}
                readOnly={busy || thinking}
                placeholder={`Ask ${selected} to help with your business…`}
                value={text}
                onChange={(e) => {
                  set(e.target.value);
                  report("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(text);
                  }
                }}
              />
              {thinking && (
                <small role="status" className="thinking row">
                  <Face name={selected} size={26} />
                  {selected} is reading your request
                  <span aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </small>
              )}
              <div className="composerTools row">
                <input
                  hidden
                  type="file"
                  accept=".txt,.csv,.md"
                  ref={file}
                  onChange={(e) => {
                    if (e.target.files?.[0]) void attach(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  className="icon"
                  disabled={busy}
                  onClick={() => file.current?.click()}
                  title="Attach text or CSV"
                  aria-label="Attach text or CSV"
                >
                  <Paperclip size={19} />
                </button>
                <Voice
                  key={chat?.id || agent}
                  language={f.language}
                  onBusy={voice}
                  onText={(s) => set((t) => `${t} ${s}`.trim())}
                />
                <button
                  className="icon primary"
                  disabled={!text.trim() || busy || thinking}
                  aria-label="Send to team"
                  onClick={() => send(text)}
                >
                  <ArrowUp size={21} />
                </button>
              </div>
              {error && <small role="status">{error}</small>}
            </div>
            <small>Simulated matches today. Nothing sends or spends without your approval.</small>
          </div>
        )}
      </div>
      {details && (
        <>
          <button
            aria-label="Close details"
            className="scrim detailsScrim"
            onClick={() => panel(false)}
          />
          <aside className="details stack" aria-label="Business details">
            <div className="between">
              <h3>Business memory</h3>
              <button className="icon" aria-label="Close details" onClick={() => panel(false)}>
                <X />
              </button>
            </div>
            <small>{profile.example ? "Example data" : "From you · Confirmed during setup"}</small>
            <Memory profile={profile} />
            {f.ceiling && <small>Your private ceiling is never shared with the other side.</small>}
            <Link to="/onboarding" className="link">
              Edit details
            </Link>
            <h3>Money & records</h3>
            <p>
              {data.work.filter((w) => w.status === "Approved").length} approved · {waiting} pending
              <br />
              No verified earnings or savings.
            </p>
            <h3>Agent work</h3>
            {data.searched.map((s) => (
              <small key={s}>
                Echo · Checked simulated {s.toLowerCase()} against your{" "}
                {s === "Customers" ? "offer" : "need"}.
              </small>
            ))}
            {!data.chats.length && !data.work.length && (
              <small>Your team’s work will appear here.</small>
            )}
            {jobError && (
              <small className="error" role="alert">
                {jobError}
              </small>
            )}
            {data.jobs?.map((job) => (
              <div key={job.id}>
                <small>
                  {job.label} · {job.status}
                </small>
                {job.status === "failed" && (
                  <button className="link" onClick={() => retry(job.id)}>
                    Retry
                  </button>
                )}
              </div>
            ))}
            {!!data.audit?.length && (
              <details>
                <summary>Decision history</summary>
                {data.audit.map((a, i) => (
                  <p key={i}>
                    {new Date(a.date).toLocaleDateString("en-IN")} · {a.action}
                  </p>
                ))}
              </details>
            )}
            {data.chats
              .flatMap((c) => c.messages.filter((m) => m.agent))
              .slice(0, 5)
              .map((m, i) => (
                <div key={i}>
                  <b>{m.agent}</b>
                  <p>{m.text}</p>
                </div>
              ))}
            <small>
              Local rules handle team tasks. Where available, your browser’s on-device AI helps
              interpret requests. Searches run on request, not in the background.
            </small>
          </aside>
        </>
      )}
      {review && <Review item={review} close={() => setReview(undefined)} finish={finish} />}
      {modal === "Quotation" ? (
        <Quote close={() => show("")} finish={finish} />
      ) : (
        modal && (
          <Modal title={modal} close={() => show("")}>
            {modal === "Account" && (
              <>
                <p>{email || "Guest session · this tab only"}</p>
                {error && (
                  <p role="alert" className="error">
                    {error}
                  </p>
                )}
                <Link className="link" to="/onboarding">
                  Edit business memory
                </Link>
                <Link to="/privacy">Privacy and deletion</Link>
                {email ? (
                  <button onClick={() => logout(false)}>Log out</button>
                ) : (
                  <div className="row">
                    <Link className="link" to="/login">
                      Login
                    </Link>
                    <Link className="link" to="/signup">
                      Create account
                    </Link>
                  </div>
                )}
                <DemoControls />
              </>
            )}
            {modal === "New request" && (
              <>
                <p>What should your team work on?</p>
                <div className="choices">
                  {["Find customers", "Find suppliers", ...tasks].map((t) => (
                    <button key={t} onClick={() => send(t)}>
                      {t}
                    </button>
                  ))}
                </div>
                <label>
                  Or describe a task
                  <textarea rows={3} value={query} onChange={(e) => filter(e.target.value)} />
                </label>
                <button
                  className="btn primary"
                  disabled={!query.trim()}
                  onClick={() => send(query)}
                >
                  Ask the team
                </button>
              </>
            )}
            {modal === "Choose your agent" &&
              team.map((a) => (
                <button className="row" key={a} onClick={() => goChat(undefined, a)}>
                  <Face name={a} />
                  {a}
                  <small>{agents[a][0]}</small>
                </button>
              ))}
            {modal === "Search chats" && (
              <>
                <input
                  aria-label="Search chats"
                  placeholder="Search messages"
                  value={query}
                  onChange={(e) => filter(e.target.value)}
                />
                {results.length ? recent(results) : <p>No matching chats.</p>}
              </>
            )}
          </Modal>
        )
      )}
    </main>
  );
}
