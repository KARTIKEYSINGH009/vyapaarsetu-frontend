import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { agents, type Agent } from "./ui";
import { useAccount } from "./store";
import "./hero-team.css";

// Crop coordinates in the original 1280 × 960 portrait. The eyelids and the
// movable pieces share one transparent sheet in that coordinate system.
type Box = [number, number, number, number];
type Layer = {
  name: Agent;
  body: Box;
  eyes: Box;
  joint?: Box;
  hit: string;
  pace: number;
  blink: number;
  column: number;
  row: number;
};
const layers: Layer[] = [
  {
    name: "Echo",
    body: [40, 102, 522, 606],
    eyes: [217, 251, 405, 356],
    hit: "2% 62%, 10% 30%, 27% 8%, 54% 2%, 89% 18%, 94% 80%, 46% 94%, 17% 91%",
    pace: 6.4,
    blink: 5.7,
    column: 20,
    row: 0,
  },
  {
    name: "Tally",
    body: [798, 110, 1244, 804],
    eyes: [916, 268, 1099, 363],
    joint: [840, 110, 995, 231],
    hit: "2% 53%, 13% 3%, 36% 0%, 95% 12%, 99% 61%, 89% 98%, 58% 93%, 4% 66%",
    pace: 7.3,
    blink: 7.1,
    column: 81,
    row: 0,
  },
  {
    name: "Kito",
    body: [420, 0, 870, 634],
    eyes: [552, 229, 748, 313],
    joint: [615, 0, 807, 131],
    hit: "2% 51%, 10% 32%, 22% 20%, 45% 12%, 50% 0%, 81% 1%, 82% 19%, 97% 36%, 96% 78%, 28% 94%, 9% 81%",
    pace: 5.9,
    blink: 6.6,
    column: 50,
    row: 0,
  },
  {
    name: "Pico",
    body: [88, 438, 494, 882],
    eyes: [238, 551, 426, 636],
    hit: "2% 29%, 8% 25%, 15% 33%, 30% 18%, 60% 2%, 84% 20%, 96% 47%, 88% 91%, 34% 98%, 2% 63%",
    pace: 6.8,
    blink: 5.3,
    column: 21,
    row: 1,
  },
  {
    name: "Aster",
    body: [715, 428, 1174, 894],
    eyes: [858, 573, 922, 635],
    joint: [942, 701, 1122, 864],
    hit: "7% 25%, 34% 20%, 54% 2%, 64% 8%, 73% 28%, 97% 40%, 80% 71%, 88% 87%, 59% 97%, 8% 88%",
    pace: 5.5,
    blink: 8.3,
    column: 77,
    row: 1,
  },
  {
    name: "Moss",
    body: [431, 383, 814, 899],
    eyes: [522, 594, 717, 682],
    joint: [431, 385, 664, 535],
    hit: "2% 20%, 15% 12%, 35% 14%, 42% 3%, 55% 2%, 56% 15%, 43% 23%, 77% 30%, 96% 50%, 93% 77%, 79% 97%, 20% 97%, 3% 72%, 9% 44%, 28% 29%, 6% 26%",
    pace: 7.7,
    blink: 6.1,
    column: 49,
    row: 1,
  },
];
const stage: Box = [0, 0, 1280, 960];
function position([x, y, r, b]: Box, [left, top, right, bottom] = stage): CSSProperties {
  return {
    left: `${(100 * (x - left)) / (right - left)}%`,
    top: `${(100 * (y - top)) / (bottom - top)}%`,
    width: `${(100 * (r - x)) / (right - left)}%`,
    height: `${(100 * (b - y)) / (bottom - top)}%`,
  };
}
function detail(box: Box, body: Box): CSSProperties {
  const [x, y, r, b] = box,
    w = r - x,
    h = b - y;
  return {
    ...position(box, body),
    backgroundSize: `${128000 / w}% ${96000 / h}%`,
    backgroundPosition: `${(100 * x) / (1280 - w)}% ${(100 * y) / (960 - h)}%`,
  };
}
export default function HeroTeam({ children }: { children: ReactNode }) {
  const { data } = useAccount();
  const stageRef = useRef<HTMLDivElement>(null);
  const touch = useRef(false);
  const [active, setActive] = useState<Layer>();
  const [pinned, pin] = useState(false);
  function close() {
    setActive(undefined);
    pin(false);
  }
  useEffect(() => {
    if (!pinned) return;
    function outside(event: PointerEvent) {
      if (!stageRef.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [pinned]);
  const destination = (name: Agent) =>
    data.profile ? `/workspace?agent=${name}` : `/#agent-${name}`;
  const action = (name: Agent) => `${data.profile ? "Chat with" : "Meet"} ${name}`;
  return (
    <div
      className="heroArt"
      ref={stageRef}
      role="group"
      aria-label="Meet your six agents"
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse" && !pinned) close();
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      {layers.map((layer, i) => {
        const { name, body, eyes, joint, hit, pace, blink } = layer;
        const current = active?.name === name;
        const style = {
          ...position(body),
          "--order": i,
          "--pace": `${pace}s`,
          "--blink": `${blink}s`,
          "--phase": `${-i * 1.41}s`,
        } as CSSProperties;
        return (
          <div className={`crewMember ${name}`} key={name} style={style} data-active={current}>
            <div className="crewLift" aria-hidden="true">
              <div className="crewIdle">
                <img
                  src={`/crew/${name}.webp`}
                  alt=""
                  draggable={false}
                  fetchPriority="high"
                  width={body[2] - body[0]}
                  height={body[3] - body[1]}
                />
                <span className="eyelids" style={detail(eyes, body)} />
                {joint && <span className="joint" style={detail(joint, body)} />}
              </div>
            </div>
            <Link
              className="crewHit"
              to={destination(name)}
              aria-label={`${action(name)}, ${agents[name][0]}. ${agents[name][2]}`}
              style={{ clipPath: `polygon(${hit})` }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") {
                  setActive(layer);
                  pin(false);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && !pinned) close();
              }}
              onPointerDown={(e) => {
                touch.current = e.pointerType !== "mouse";
              }}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) setActive(layer);
              }}
              onClick={(e) => {
                if (e.detail !== 0 && touch.current && !(current && pinned)) {
                  e.preventDefault();
                  setActive(layer);
                  pin(true);
                } else close();
              }}
            />
          </div>
        );
      })}
      {children}
      {active && (
        <div
          key={active.name}
          className="crewHint"
          data-pinned={pinned}
          style={
            { "--anchor": `${active.column}%`, bottom: active.row ? "46%" : "81%" } as CSSProperties
          }
        >
          <strong>{active.name}</strong> · {agents[active.name][0]}
          <small>{agents[active.name][2]}</small>
          {pinned && (
            <Link to={destination(active.name)} onClick={close} className="link row">
              {action(active.name)}
              <ArrowRight size={15} />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
