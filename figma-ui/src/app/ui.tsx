import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, Outlet, useLocation } from "react-router";
import { ArrowRight, Check, ChevronDown, Menu, Monitor, Moon, Sun, X } from "lucide-react";
import { useAccount } from "./store";

export const agents = {
  Kito: [
    "Team lead",
    "Beanie",
    "Understands your aim and assigns work.",
    "Plans a customer search for a repair shop.",
  ],
  Echo: [
    "Match finder",
    "Headphones",
    "Listens and finds customers, suppliers and partners.",
    "Finds canteens looking for a local bakery.",
  ],
  Pico: [
    "Writer",
    "Bandana",
    "Drafts replies, quotes and follow-ups for your approval.",
    "Writes a demo invite for an AI agent maker.",
  ],
  Moss: [
    "Connector",
    "Leaf sprouts",
    "Brings similar needs or offers together for a better deal.",
    "Looks for weavers who could buy yarn together.",
  ],
  Aster: [
    "Guardian",
    "Star with a scarf",
    "Stops hidden fees and unsafe commitments.",
    "Flags a missing delivery cost on a fabric quote.",
  ],
  Tally: [
    "Number keeper",
    "Overalls",
    "Checks prices, margins and records.",
    "Checks a saree seller’s margin after packing costs.",
  ],
};
export type Agent = keyof typeof agents;
export const team = Object.keys(agents) as Agent[];
export function Face({ name, size = 36 }: { name: Agent; size?: number }) {
  return (
    <img
      className="face"
      width={size}
      height={size}
      src={`/${name}.webp`}
      alt={name}
      decoding="sync"
    />
  );
}
export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/bridge.svg" width="43" height="36" alt="" />
      VyapaarSetu
    </Link>
  );
}
export function TeamArt() {
  return (
    <img
      src="/team.webp"
      fetchPriority="high"
      width="1280"
      height="960"
      className="portrait"
      alt="Echo in headphones, Kito in a beanie, Tally in overalls, Pico in a bandana, Moss with sprouts and Aster the star in a scarf"
    />
  );
}
const themes = { System: Monitor, Light: Sun, Dark: Moon };
type Mode = keyof typeof themes;
const Color = createContext({ mode: "System" as Mode, setMode: (_m: Mode) => {} });
export function Shell() {
  const [mode, setMode] = useState<Mode>(
    () => (document.documentElement.dataset.theme as Mode) || "System",
  );
  const { pathname, hash, key } = useLocation();
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode;
    try {
      localStorage.setItem("vs-theme", mode);
    } catch {}
  }, [mode]);
  useLayoutEffect(() => {
    const isPublic = ["/", "/privacy", "/terms", "/contact"].includes(pathname);
    const section = pathname.split("/").pop() || "";
    document.title = section
      ? `${section[0].toUpperCase() + section.slice(1)} · VyapaarSetu`
      : "VyapaarSetu — Business Bridge for any business";
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      const agent = hash.startsWith("#agent-");
      if (agent) target?.focus({ preventScroll: true });
      target?.scrollIntoView({
        block: agent ? "center" : "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    } else window.scrollTo(0, 0);
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = isPublic ? "index,follow" : "noindex,nofollow";
    const link = document.createElement("link");
    link.rel = "canonical";
    link.href = location.origin + pathname;
    document.head.append(robots);
    if (isPublic) document.head.append(link);
    return () => {
      link.remove();
      robots.remove();
    };
  }, [pathname, hash, key]);
  return (
    <Color.Provider value={{ mode, setMode }}>
      <Outlet />
    </Color.Provider>
  );
}
export function Theme({ label = false }: { label?: boolean }) {
  const { mode, setMode } = useContext(Color),
    ref = useRef<HTMLDivElement>(null);
  const [open, toggle] = useState(false);
  useEffect(() => {
    if (!open) return;
    function close(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) toggle(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const Icon = mode === "Dark" ? Moon : mode === "System" && label ? Monitor : Sun;
  return (
    <div
      className="theme"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          toggle(false);
          ref.current?.querySelector("button")?.focus();
        }
      }}
    >
      <button
        className="row"
        aria-label={"Theme: " + mode}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Icon size={20} />
        {label && mode}
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="menuBox">
          {(Object.keys(themes) as Mode[]).map((m) => {
            const I = themes[m];
            return (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  ref.current?.querySelector("button")?.focus();
                  toggle(false);
                }}
              >
                <I size={17} />
                {m}
                {mode === m && <Check size={16} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modalBody stack">
        <div className="between">
          <h3>{title}</h3>
          <button type="button" className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
const nav = ["How it works", "Agents", "Examples", "Pricing", "FAQ"];
export function Start({ arrow = true }: { arrow?: boolean }) {
  const { data } = useAccount();
  return (
    <Link className="btn primary" to={data.profile ? "/workspace" : "/onboarding"}>
      {data.profile ? "Open workspace" : "Set up your team"}
      {arrow && <ArrowRight size={19} />}
    </Link>
  );
}
function Nav({ close }: { close?: () => void }) {
  return (
    <>
      {nav.map((n) => (
        <Link onClick={close} key={n} to={"/#" + n.toLowerCase().replaceAll(" ", "-")}>
          {n}
        </Link>
      ))}
    </>
  );
}
export function Header({ compact = false }: { compact?: boolean }) {
  const [open, toggle] = useState(false);
  const { email } = useAccount();
  return (
    <header className="siteHead">
      <div className="wrap between">
        <Brand />
        {!compact && (
          <nav>
            <Nav />
          </nav>
        )}
        <div className="headActions row">
          <Theme />
          {!compact && (
            <>
              {!email && <Link to="/login">Login</Link>}
              <Start arrow={false} />
              <button aria-label="Menu" className="icon hamburger" onClick={() => toggle(true)}>
                <Menu />
              </button>
            </>
          )}
        </div>
      </div>
      {open && (
        <Modal title="VyapaarSetu" close={() => toggle(false)}>
          <Nav close={() => toggle(false)} />
          {!email && <Link to="/login">Login</Link>}
          <Start />
        </Modal>
      )}
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="between">
          <Brand />
          <Theme label />
        </div>
        <p>Business Bridge for any business.</p>
        <nav>
          <Nav />
          {["Login", "Signup", "Privacy", "Terms", "Contact"].map((n) => (
            <Link key={n} to={"/" + n.toLowerCase()}>
              {n}
            </Link>
          ))}
        </nav>
        <div className="credits between">
          <span>
            <b>TEAM SON</b> · Dhyey Patel, Kartikey Singh, Khushi Purwar
          </span>
          <span>GHCI 27 · Human-Centered AI: Solving for Scale, Solving for All.</span>
        </div>
      </div>
    </footer>
  );
}
