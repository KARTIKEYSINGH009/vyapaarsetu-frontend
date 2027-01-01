import { useState } from "react";
import { useNavigate } from "react-router";
import { useAccount } from "./store";
import { Modal } from "./ui";
export function DemoControls({ setup = false, reset }: { setup?: boolean; reset?: () => void }) {
  const { email, exit } = useAccount(),
    nav = useNavigate();
  const [menu, open] = useState(false),
    [action, choose] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const choices = (
    <div className="demoOptions">
      {["Start over", "New business", "Clear demo data"].map((a) => (
        <button
          key={a}
          type="button"
          onClick={() => {
            open(false);
            choose(a);
          }}
        >
          {a}
        </button>
      ))}
    </div>
  );
  async function clear() {
    wait(true);
    try {
      await exit(true);
      reset?.();
      choose("");
      nav(action === "Clear demo data" ? "/" : "/onboarding", { replace: true });
    } catch {
      fail("Unable to reset this session. Please retry.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      {setup ? (
        <button type="button" className="link" onClick={() => open(true)}>
          Start over
        </button>
      ) : (
        choices
      )}
      {menu && (
        <Modal title="Demo options" close={() => open(false)}>
          {choices}
        </Modal>
      )}
      {action && (
        <Modal title={action + "?"} close={() => choose("")}>
          <p>
            {email ? "This signs you out without deleting your account or server data. " : ""}This
            clears the demo profile, conversations, matches and decisions in this tab.{" "}
            {action === "Clear demo data"
              ? "You’ll return home."
              : "Team setup will start with empty fields."}
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="button" disabled={busy} className="btn primary" onClick={clear}>
            {action}
          </button>
          <button type="button" onClick={() => choose("")}>
            Cancel
          </button>
        </Modal>
      )}
    </>
  );
}
export function AimQuestion({ select }: { select: (aim: string) => void }) {
  return (
    <div className="clarify">
      <b>Which should we look for first?</b>
      <p>
        Your aim and current need point to different sides of the bridge. Choose one to start. You
        can still search both.
      </p>
      <div className="choices">
        <button type="button" onClick={() => select("Find customers")}>
          Customers first
        </button>
        <button type="button" onClick={() => select("Find suppliers")}>
          Suppliers first
        </button>
      </div>
    </div>
  );
}
