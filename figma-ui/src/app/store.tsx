import { accountSession, ApiError, request } from "./api";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Agent } from "./ui";

export interface Profile {
  roles: string[];
  aim: string;
  confirmedAim?: boolean;
  example?: boolean;
  fields: Record<string, string>;
}
export type Side = "Customers" | "Suppliers";
export interface Message {
  agent?: Agent;
  text: string;
  side?: Side;
  action?: "review" | "memory" | "record" | "quote" | "both" | "blocked";
  draft?: string;
}
export interface Chat {
  id: string;
  agent: Agent;
  messages: Message[];
}
export interface Work {
  id: string;
  type: "Draft" | "Follow-up" | "Match" | "Task" | "Order" | "Quotation";
  agent: Agent;
  party: string;
  note: string;
  date: string;
  simulated: boolean;
  status: "Waiting" | "Approved" | "Rejected" | "Blocked";
  reason?: string;
  amount?: string;
  breakdown?: string;
  side?: Side;
}
export interface Data {
  name: string;
  jobs?: { id: string; label: string; status: "pending" | "failed" | "completed" }[];
  audit?: { date: string; action: string }[];
  profile?: Profile;
  chats: Chat[];
  work: Work[];
  dismissed: string[];
  searched: Side[];
}
const blank = (): Data => ({ name: "", chats: [], work: [], dismissed: [], searched: [] });
const guest = "vyapaar.guest";
interface Session {
  email?: string;
  data: Data;
}
function readGuest(): Session {
  try {
    return { data: { ...blank(), ...JSON.parse(sessionStorage.getItem(guest) || "{}") } };
  } catch {
    return { data: blank() };
  }
}
interface Account {
  data: Data;
  email?: string;
  update: (patch: Partial<Data>) => void;
  auth: (email: string, password: string, name?: string) => Promise<boolean>;
  exit: (clearDemo?: boolean) => Promise<void>;
}
const Context = createContext<Account>(null!);
export const useAccount = () => useContext(Context);
export function AccountProvider({ children }: { children: ReactNode }) {
  const [session, set] = useState(readGuest),
    [error, fail] = useState(""),
    [ready, loaded] = useState(false);
  const latest = useRef(session),
    queue = useRef(Promise.resolve()),
    pending = useRef<Partial<Data>>({});
  function replace(next: Session) {
    latest.current = next;
    set(next);
  }
  useEffect(() => {
    let live = true;
    accountSession()
      .then(({ email, data }) => {
        if (live) replace({ email, data: { ...blank(), ...data } });
      })
      .catch((e) => {
        if (live && e instanceof ApiError && ![401, 404].includes(e.status))
          fail("Account unavailable. You’re in guest mode.");
      })
      .finally(() => {
        if (live) loaded(true);
      });
    return () => {
      live = false;
    };
  }, []);
  function update(patch: Partial<Data>) {
    const current = latest.current;
    if (patch.work) {
      const changed = patch.work.filter((w) => !current.data.work.includes(w));
      patch.audit = [
        ...changed.map((w) => ({
          date: new Date().toISOString(),
          action: `${w.agent} · ${w.type} · ${w.status}`,
        })),
        ...(current.data.audit || []),
      ];
    }
    const next = { ...current, data: { ...current.data, ...patch } };
    replace(next);
    if (!next.email) {
      try {
        sessionStorage.setItem(guest, JSON.stringify(next.data));
        fail("");
      } catch {
        fail("Demo changes are in memory only. Check browser storage.");
      }
      return;
    }
    // Job and audit displays are read-only projections of server state.
    const { jobs, audit, ...changes } = patch;
    pending.current = { ...pending.current, ...changes };
    queue.current = queue.current.then(async () => {
      const changes = pending.current;
      if (!Object.keys(changes).length) return;
      pending.current = {};
      try {
        await request("workspace", changes, "PATCH");
        fail("");
      } catch (e) {
        pending.current = { ...changes, ...pending.current };
        fail(`Changes not saved. ${(e as Error).message}`);
      }
    });
  }
  async function auth(email: string, password: string, name?: string) {
    await queue.current;
    await request(name ? "auth/signup" : "auth/login", {
      email: email.trim(),
      password,
      ...(name ? { name, acceptedTerms: true, acceptedPrivacy: true } : {}),
    });
    const result = await accountSession();
    if (result.email.toLowerCase() !== email.trim().toLowerCase())
      throw Error("The returned session doesn’t match this email. Please log in again.");
    pending.current = {};
    const data = { ...blank(), ...result.data };
    replace({ email: result.email, data });
    fail("");
    return !!data.profile;
  }
  async function exit(clearDemo = false) {
    await queue.current;
    if (session.email) await request("auth/logout", {});
    if (clearDemo) sessionStorage.removeItem(guest);
    pending.current = {};
    replace(readGuest());
    fail("");
  }
  return (
    <Context.Provider value={{ data: session.data, email: session.email, update, auth, exit }}>
      {ready ? (
        children
      ) : (
        <div className="boot" role="status">
          <img src="/bridge.svg" width="56" alt="" />
          Opening VyapaarSetu…
        </div>
      )}
      {error && (
        <div className="saveError" role="alert">
          {error}{" "}
          <button onClick={() => (error.startsWith("Account") ? location.reload() : update({}))}>
            Retry
          </button>{" "}
          <button onClick={() => fail("")}>Dismiss</button>
        </div>
      )}
    </Context.Provider>
  );
}
