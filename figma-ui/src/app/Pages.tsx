import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";
import { Footer, Header, TeamArt } from "./ui";
import { useAccount } from "./store";
import { request } from "./api";
import "./forms.css";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function Auth() {
  const { pathname } = useLocation(),
    signup = pathname === "/signup",
    reset = pathname === "/reset-password",
    nav = useNavigate(),
    { auth } = useAccount();
  const [visible, toggle] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [notice, notify] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const name = String(fields.get("name") || "").trim(),
      email = String(fields.get("email") || "").trim(),
      password = String(fields.get("password") || "");
    notify("");
    if (signup && !name) return fail("Please enter your name.");
    if (!emailPattern.test(email)) return fail("Enter a valid email address.");
    if (!reset && !password) return fail("Enter your password.");
    if (signup && password.length < 8) return fail("Use at least 8 characters for your password.");
    if (signup && !fields.has("consent"))
      return fail("Read and accept the Terms and Privacy notice to create an account.");
    fail("");
    wait(true);
    try {
      if (reset) {
        await request("auth/forgot-password", { email });
        notify(
          "Request accepted. If there’s an account for this email, check your inbox for reset instructions.",
        );
        return;
      }
      const ready = await auth(email, password, name);
      nav(!signup && ready ? "/workspace" : "/onboarding", { replace: true });
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Header compact />
      <main className="wrap authPage">
        <div>
          <h1>
            Both sides.
            <br />
            One bridge.
          </h1>
          <TeamArt />
        </div>
        <form
          className="stack"
          key={pathname}
          onSubmit={submit}
          noValidate
          aria-describedby="authResponse"
        >
          <h2>{signup ? "Join VyapaarSetu" : reset ? "Reset password" : "Welcome back"}</h2>
          {reset && <p>Enter your account email to request a reset link.</p>}
          {signup && (
            <label>
              Name
              <input name="name" required autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input type="email" name="email" required autoComplete="email" />
          </label>
          {!reset && (
            <div>
              <label htmlFor="password">Password</label>
              <div className="password">
                <input
                  id="password"
                  type={visible ? "text" : "password"}
                  name="password"
                  required
                  minLength={signup ? 8 : undefined}
                  autoComplete={signup ? "new-password" : "current-password"}
                  placeholder={signup ? "At least 8 characters" : ""}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => toggle(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}
          {signup ? (
            <label className="row consent">
              <input type="checkbox" name="consent" required />
              <span>
                I agree to the{" "}
                <Link target="_blank" rel="noopener" className="link" to="/terms">
                  Terms
                </Link>{" "}
                and{" "}
                <Link target="_blank" rel="noopener" className="link" to="/privacy">
                  Privacy notice
                </Link>
                .
              </span>
            </label>
          ) : (
            !reset && (
              <Link className="link self-start" to="/reset-password">
                Forgot password?
              </Link>
            )
          )}
          <div id="authResponse" aria-live="polite">
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            {notice && <p>{notice}</p>}
          </div>
          <button disabled={busy} className="btn primary">
            {busy
              ? "Please wait…"
              : signup
                ? "Create account"
                : reset
                  ? "Request reset link"
                  : "Login"}
            <ArrowRight size={18} />
          </button>
          <div className="between authLinks">
            <span>
              {signup ? "Already registered? " : reset ? "" : "New here? "}
              <Link className="link" to={signup || reset ? "/login" : "/signup"}>
                {signup || reset ? "Login" : "Sign up"}
              </Link>
            </span>
            <Link className="link" to="/onboarding">
              Try the demo
            </Link>
          </div>
        </form>
      </main>
    </>
  );
}
const legal = {
  "/privacy": [
    [
      "Business memory",
      "We use your business details, needs, offers, conversations and decisions to find matches, check prices and prepare drafts. You can inspect or correct these details in your workspace. The guest demo uses temporary tab storage. Signed-in requests go to the account service, not a separate database in this interface.",
    ],
    [
      "Voice and language",
      "TinyASR downloads the selected language pack. Its model host receives standard network information such as your IP address. Audio stays on your device. Only the transcript you confirm and submit becomes part of your work.",
    ],
    [
      "What the other side sees",
      "Your ceiling and target margin are private. They are used to check terms, never shared with the other side. The simulated catalogue cannot receive messages. Approval saves a decision, not an order or payment. Check edited drafts before copying them elsewhere.",
    ],
    [
      "Account access and sharing",
      "The account server is responsible for hashing passwords, protecting sessions, limiting attempts and handling reset requests. Hosting and database providers process account data to operate the service. Contact enquiries go to the team when submitted through a connected form, or through your email provider if you send a draft.",
    ],
    [
      "Retention and deletion",
      "Use Account → Clear demo data to clear this tab’s demo. Closing the tab normally ends the guest session. Theme and downloaded packs may remain until you clear site data. For account access, correction, retention details or deletion, contact the controller below. A demo reset does not delete server data. No fixed server retention period has been provided.",
    ],
  ],
  "/terms": [
    [
      "What you can try",
      "VyapaarSetu connects both sides of a business. Demo matches and sample prices are simulated. They are not verified people, live quotes or recommendations. Check the other party and all terms independently.",
    ],
    [
      "Your account",
      "Use accurate information and only share information you have permission to use. Protect your login and request a reset if you lose access. Do not include passwords or bank details in messages.",
    ],
    [
      "Approval and private limits",
      "Review quantities, totals and fees yourself. Approval saves your decision only. It does not send a message, place an order or spend money. Your private ceiling is not a quote for the other side. Rejected work is excluded from Records; decision history may show the rejection.",
    ],
    [
      "Pricing and data",
      "There is no billing today. Any future success fee must be tied to measurable value and agreed before charging. See Privacy for sharing, retention and how to request deletion.",
    ],
  ],
};
const address = import.meta.env.VITE_CONTACT_EMAIL;
function Contact() {
  const [status, report] = useState(""),
    [busy, wait] = useState(false),
    [failed, retry] = useState(false),
    [draft, useDraft] = useState(false);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    const name = String(f.get("name")).trim(),
      message = String(f.get("message")).trim(),
      email = String(f.get("email")).trim();
    if (!name || !message || !emailPattern.test(email))
      return report("Enter your name, a valid email and a message.");
    report("");
    wait(true);
    retry(false);
    try {
      if (draft) {
        location.href = `mailto:${address || ""}?subject=VyapaarSetu%20enquiry&body=${encodeURIComponent(`${message}\n\n${name}\n${email}`)}`;
        report(
          `Review the draft in your email app.${address ? "" : " Add the team’s address before sending."} Nothing was sent by this website.`,
        );
        return;
      }
      const result = await request("contact", { name, email, message });
      if (
        result !== null &&
        !(
          result?.accepted === true ||
          result?.success === true ||
          result?.ok === true ||
          result?.id
        )
      )
        throw Error("Submission not confirmed.");
      report("Your enquiry was accepted by the server.");
      form.reset();
    } catch (e) {
      retry(true);
      report(
        (e as { status?: number }).status === 404
          ? "No contact endpoint is connected. Nothing was sent. Prepare an email draft instead."
          : "Delivery wasn’t confirmed. Retry or prepare an email draft.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <form className="stack" onSubmit={send}>
      <p>
        Contact TEAM SON about your business, account or data.
        {address && (
          <>
            {" "}
            Email:{" "}
            <a href={"mailto:" + address} className="link">
              {address}
            </a>
          </>
        )}
      </p>
      <label>
        Name
        <input name="name" required autoComplete="name" />
      </label>
      <label>
        Email
        <input type="email" name="email" required autoComplete="email" />
      </label>
      <label>
        Message
        <textarea rows={5} name="message" required maxLength={1200} />
      </label>
      <button disabled={busy} className="btn primary">
        <Mail size={18} />
        {busy ? "Please wait…" : draft ? "Open email draft" : failed ? "Retry" : "Send message"}
      </button>
      <p role="status">{status}</p>
      {(failed || draft) && (
        <button
          type="button"
          className="link"
          onClick={() => {
            useDraft(!draft);
            report(
              draft
                ? ""
                : address
                  ? "Review the message in your email app."
                  : "No inbox is configured. You’ll need to add the recipient in your email app.",
            );
          }}
        >
          {draft ? "Back to contact form" : "Use email instead"}
        </button>
      )}
    </form>
  );
}
export function Info() {
  const { pathname } = useLocation(),
    page =
      pathname === "/contact"
        ? "Contact"
        : pathname === "/privacy"
          ? "Privacy"
          : pathname === "/terms"
            ? "Terms"
            : "Page not found";
  return (
    <>
      <Header />
      <main className="reading stack">
        <h1>{page}</h1>
        {page === "Contact" ? (
          <Contact />
        ) : pathname in legal ? (
          <>
            <small>Last updated 1 January 2027 · VyapaarSetu</small>
            {legal[pathname as keyof typeof legal].map(([title, p]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{p}</p>
              </article>
            ))}
            <article>
              <h3>Controller and contact</h3>
              <p>
                {import.meta.env.VITE_DATA_CONTROLLER || "TEAM SON · VyapaarSetu"} ·{" "}
                <Link to="/contact" className="link">
                  Contact the team
                </Link>
                {address && ` · ${address}`}
              </p>
            </article>
          </>
        ) : (
          <Link to="/">Back to home</Link>
        )}
      </main>
      <Footer />
    </>
  );
}
