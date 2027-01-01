import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Play, Plus, ShieldCheck } from "lucide-react";
import { useLocation } from "react-router";
import { agents, Face, Footer, Header, Modal, Start, team, TeamArt } from "./ui";
import HeroTeam from "./HeroTeam";
import "./landing.css";

const steps = [
  [
    "Tell your story once.",
    "Speak or type what you offer, what you need, who you serve, where you work and your aim.",
  ],
  [
    "Your team bridges both sides.",
    "Echo finds people, Moss connects supply with demand, Tally checks margins and Aster stops hidden costs.",
  ],
  [
    "You approve.",
    "Pico prepares drafts. Kito brings you the decision. Nothing sends, spends or commits without your yes.",
  ],
];
const examples = [
  ["Tailor", "Made-to-measure blouses for local customers", "Fabric from a reliable supplier"],
  ["Kirana", "Everyday groceries for nearby households", "Fresh stock from distributors"],
  [
    "AI agent maker",
    "Custom AI agents for small business clients",
    "Clients for demos and integration partners",
  ],
  ["Saree seller", "Sarees for boutiques and individual buyers", "Better supply from weavers"],
  ["Repair shop", "Repairs for local customers", "Spare parts from distributors"],
  ["Marketplace", "A way for sellers to reach buyers", "Buyers and sellers in the same category"],
  [
    "Pickle maker",
    "Homemade pickles for local shops",
    "Jars from a jar owner who wants to sell them",
  ],
];
const pricing = [
  ["Starter", "0", "Try your team and set up your business."],
  ["Growth", "299", "Regular customer and supplier searches, drafts, records and follow-ups."],
  ["Scale", "999", "More matches, pooled needs and team work for growing businesses."],
];
const faq = [
  [
    "What is VyapaarSetu?",
    "It means Business Bridge. It connects supply and demand and gives the owner a personal AI agent team.",
  ],
  [
    "Which businesses can use it?",
    "Any business: service, seller, manufacturer, trader, marketplace, creator or local shop.",
  ],
  [
    "Does it only help buying?",
    "No. It helps find customers, suppliers, partners, prices, follow-ups, records and growth work.",
  ],
  [
    "Are matches real today?",
    "Seeded matches are simulated and labelled simulated. The team never invents real people.",
  ],
  ["Does anything send automatically?", "No. Messages are drafts. Owner approval is required."],
  [
    "What languages?",
    "Speak in simple words using English, Hindi, Marathi, Tamil, Telugu, Bengali or Gujarati where voice packs are available. The interface is in English.",
  ],
  ["What if the team does not know something?", "It asks. It does not invent business facts."],
];
function Portrait() {
  return (
    <HeroTeam>
      <svg viewBox="0 0 800 600" aria-hidden="true" className="annotations">
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M39 70q-5 32 23 46m-14-1 15 2-2-15M331 10q25-12 49 16m-14-6 15 7-1-15M724 52q-2 31-37 40m10-13-11 14 17 1" />
          <path d="M39 529q-8-27 13-49m-14 6 15-8 1 16M351 619q28-10 30-46m-9 12 9-13 8 14M746 542q-37 6-49-16m1 16-3-17 16 4" />
        </g>
        <text x="1" y="61" transform="rotate(-10 1 61)">
          Echo
        </text>
        <text x="257" y="19" transform="rotate(-7 257 19)">
          Kito
        </text>
        <text x="691" y="31" transform="rotate(9 691 31)">
          Tally
        </text>
        <text x="8" y="572" transform="rotate(7 8 572)">
          Pico
        </text>
        <text x="263" y="632" transform="rotate(-6 263 632)">
          Moss
        </text>
        <text x="713" y="581" transform="rotate(-9 713 581)">
          Aster
        </text>
      </svg>
    </HeroTeam>
  );
}
function Film({ close }: { close: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [captions, setCaptions] = useState(true);
  return (
    <Modal title="Both sides. One bridge." close={close}>
      <video
        ref={video}
        controls
        playsInline
        preload="metadata"
        poster="/team.webp"
        src="/film.mp4"
        aria-label="How VyapaarSetu works for a bakery"
      >
        <track kind="captions" label="English" srcLang="en" src="/film.vtt" default />
      </video>
      <button
        className="link self-start"
        aria-pressed={captions}
        onClick={() => {
          const track = video.current?.textTracks[0];
          if (track) {
            track.mode = track.mode === "showing" ? "disabled" : "showing";
            setCaptions(track.mode === "showing");
          }
        }}
      >
        English captions: {captions ? "on" : "off"}
      </button>
      <details>
        <summary>
          Transcript <Plus />
        </summary>
        <p>
          Tell Kito what you do, in your own words. “I run a bakery. I need boxes and want to sell
          to canteens.” Echo and Moss look for packaging suppliers and canteens. Tally compares
          totals. Aster flags hidden fees. Pico prepares a draft: “Hello! Would your canteen like to
          see our bread menu?” Kito asks for your approval. Nothing goes out without it.
          VyapaarSetu, your Business Bridge. Matches are simulated today.
        </p>
      </details>
    </Modal>
  );
}
export default function Landing() {
  const [film, setFilm] = useState(false),
    [example, pick] = useState(0);
  const main = useRef<HTMLElement>(null);
  const { hash } = useLocation();
  useEffect(() => {
    if (!main.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (target.matches(".heroArt, .bridge")) {
          target.toggleAttribute("data-paused", !isIntersecting);
        } else if (isIntersecting) {
          target.classList.add("revealed");
          observer.unobserve(target);
        }
      }
    });
    main.current
      .querySelectorAll(".heroArt, .bridge, section h2, article, #faq details")
      .forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <Header />
      <main className="landing" ref={main}>
        <div className="hero wrap">
          <div className="intro">
            <span className="eyebrow">
              <ArrowLeftRight size={17} strokeWidth={2.4} />
              Business Bridge for any business
            </span>
            <h1>
              Any business.
              <br />
              <span>Your own team.</span>
            </h1>
            <p>
              VyapaarSetu means Business Bridge. Tell your team about your business once. They find
              customers, suppliers and opportunities, connect supply with demand, draft the work and
              bring decisions to you for approval.
            </p>
            <div className="row heroActions">
              <Start />
              <button className="btn outlineBtn" onClick={() => setFilm(true)}>
                <Play size={17} fill="currentColor" />
                Watch film
              </button>
            </div>
            <small className="row">
              <ShieldCheck size={17} />
              Simulated suppliers and matches today. No real orders or payments.
            </small>
          </div>
          <Portrait />
        </div>
        <section id="how-it-works">
          <div className="wrap">
            <h2>
              How it works
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path
                  d="M6 21 9 6M17 25 29 12M21 34 36 31"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </h2>
            <div className="three steps">
              {steps.map(([title, text], i) => (
                <article key={title}>
                  <img alt="" width={112} height={112} src={`/step${i}.webp`} />
                  <h3>
                    <span>{i + 1}</span>
                    {title}
                  </h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap" id="agents">
          <h2>Meet your team</h2>
          <div className="people">
            {team.map((name) => (
              <article
                key={name}
                tabIndex={-1}
                id={`agent-${name}`}
                aria-current={hash === `#agent-${name}` ? "location" : undefined}
                aria-label={`${name}, ${agents[name][0]}`}
              >
                <Face name={name} size={112} />
                <div>
                  <h3>
                    {name}
                    <small>{agents[name][1]}</small>
                  </h3>
                  <p>{agents[name][2]}</p>
                  <small>{agents[name][3]}</small>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section id="examples">
          <div className="wrap">
            <h2>One business, both sides.</h2>
            <p>Every owner has something to offer and something they need. Choose an example.</p>
            <div className="choices">
              {examples.map(([name], i) => (
                <button key={name} aria-pressed={example === i} onClick={() => pick(i)}>
                  {name}
                </button>
              ))}
            </div>
            <div className="bridge" aria-live="polite">
              <div key={`offer-${example}`}>
                <small>Supply · {examples[example][0]} offers</small>
                <h3>{examples[example][1]}</h3>
              </div>
              <div className="row">
                <ArrowLeftRight />
                <TeamArt />
                <ArrowLeftRight />
              </div>
              <div key={`need-${example}`}>
                <small>Demand · {examples[example][0]} needs</small>
                <h3>{examples[example][2]}</h3>
              </div>
            </div>
          </div>
        </section>
        <section id="pricing" className="wrap">
          <h2>Pricing</h2>
          <div className="three">
            {pricing.map(([name, amount, text], i) => (
              <article key={name}>
                <h3>{name}</h3>
                <strong>₹{amount}</strong>
                {i > 0 && " / month"}
                <p>{text}</p>
              </article>
            ))}
          </div>
          <div className="row">
            <Start />
            <small>
              No billing today. Success fee only on measurable value, confirmed before any charge.
            </small>
          </div>
        </section>
        <section id="faq">
          <div className="wrap">
            <h2>Questions, answered.</h2>
            <div>
              {faq.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus size={20} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
      {film && <Film close={() => setFilm(false)} />}
    </>
  );
}
