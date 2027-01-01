'use client';

import React, { useEffect, useRef, useState } from 'react';
import styles from './TableHero.module.css';
import { TABLE_AGENTS, type TableAgent } from './tableAgents';

export interface TableHeroProps {
  /** Show top hairline navigation bar (set false if your layout renders its own header) */
  showHeader?: boolean;
  /** Controlled theme override; omits to follow system prefers-color-scheme & [data-mode]/[data-theme] */
  theme?: 'light' | 'dark';
  primaryCtaHref?: string;
  secondaryCtaHref?: string;
  onPrimaryCta?: () => void;
  onSecondaryCta?: () => void;
}

function GlossyFace({
  faceCenterX,
  faceCenterY,
  mouthStyle,
  blinkDelaySec,
}: Pick<TableAgent, 'faceCenterX' | 'faceCenterY' | 'mouthStyle' | 'blinkDelaySec'>) {
  return (
    <svg
      className={styles.faceSvg}
      viewBox="0 0 100 100"
      style={
        {
          left: `${faceCenterX}%`,
          top: `${faceCenterY}%`,
          '--blink-delay': `${blinkDelaySec}s`,
        } as React.CSSProperties
      }
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.eyeGroup}>
        <ellipse cx="26" cy="48" rx="10.8" ry="15.8" fill="#151311" />
        <ellipse cx="22.8" cy="41.8" rx="3.8" ry="4.4" fill="#ffffff" />
        <circle cx="29.4" cy="54.2" r="1.7" fill="rgba(255,255,255,0.88)" />
      </g>
      <g className={styles.eyeGroup}>
        <ellipse cx="74" cy="48" rx="10.8" ry="15.8" fill="#151311" />
        <ellipse cx="70.8" cy="41.8" rx="3.8" ry="4.4" fill="#ffffff" />
        <circle cx="77.4" cy="54.2" r="1.7" fill="rgba(255,255,255,0.88)" />
      </g>
      {mouthStyle === 'open' ? (
        <g>
          <path d="M40.5 49.5 H59.5 A9.5 11.2 0 0 1 40.5 49.5 Z" fill="#201612" />
          <ellipse cx="50" cy="57.6" rx="5.5" ry="3.2" fill="#e27660" />
        </g>
      ) : (
        <path
          d="M40.8 49.8 Q50 61.5 59.2 49.8"
          fill="none"
          stroke="#151311"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Procedural wooden table with SVG grain, edge thickness, two front legs, and semantic props */
function WorkingTable() {
  return (
    <div className={styles.tableRig} aria-hidden="true">
      {/* Ground ambient shadow beneath the table */}
      <div className={styles.tableFloorShadow} />

      {/* Front wooden legs */}
      <div className={`${styles.leg} ${styles.legLeft}`} />
      <div className={`${styles.leg} ${styles.legRight}`} />

      {/* Perspective wooden tabletop */}
      <div className={styles.tableTopWrap}>
        <div className={styles.tableTop}>
          {/* Procedural SVG wood grain — zero raster image */}
          <svg
            className={styles.woodGrainSvg}
            viewBox="0 0 640 360"
            preserveAspectRatio="none"
            focusable="false"
          >
            <g className={styles.grainPaths} fill="none" strokeLinecap="round">
              <path d="M0 32 C140 24, 300 40, 480 28 C550 24, 600 30, 640 26" strokeWidth="1.4" />
              <path d="M0 68 C190 78, 360 56, 640 70" strokeWidth="1.2" />
              <path d="M0 104 C120 96, 260 112, 420 100 C520 92, 590 106, 640 98" strokeWidth="1.6" />
              <path d="M0 144 C160 156, 350 132, 520 148 C580 152, 615 144, 640 142" strokeWidth="1.1" />
              <path d="M0 184 C140 176, 310 194, 490 180 C560 174, 610 186, 640 182" strokeWidth="1.5" />
              <path d="M0 226 C180 236, 360 214, 640 228" strokeWidth="1.2" />
              <path d="M0 268 C130 258, 290 278, 470 264 C545 258, 600 266, 640 262" strokeWidth="1.5" />
              <path d="M0 310 C170 320, 380 298, 640 312" strokeWidth="1.1" />
              <ellipse cx="215" cy="186" rx="22" ry="5" strokeWidth="1" opacity="0.55" />
              <ellipse cx="472" cy="102" rx="18" ry="4" strokeWidth="1" opacity="0.45" />
            </g>
          </svg>

          {/* PROP 1: Calculator (back-left near Kito) */}
          <div className={styles.propCalculator}>
            <div className={styles.calcScreen} />
            <div className={styles.calcKeys}>
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className={`${styles.calcKey} ${i === 11 ? styles.calcKeyAccent : ''}`}
                />
              ))}
            </div>
          </div>

          {/* PROP 2: Small spiral notepad (next to calculator) */}
          <div className={styles.propSpiralPad}>
            <div className={styles.spiralRings}>
              <span /><span /><span /><span />
            </div>
            <div className={styles.padLines}>
              <span /><span /><span />
            </div>
          </div>

          {/* PROP 3: Open ruled notebook (back-center in front of Pico) */}
          <div className={styles.propNotebook}>
            <div className={styles.nbPage}>
              <span /><span /><span /><span /><span />
            </div>
            <div className={styles.nbSpine} />
            <div className={styles.nbPage}>
              <span /><span /><span /><span /><span />
            </div>
          </div>

          {/* PROP 4: Loose quote/order paper stack (back-right near Aster) */}
          <div className={styles.propLoosePapers}>
            <div className={styles.looseSheetBack}>
              <span /><span /><span />
            </div>
            <div className={styles.looseSheetFront}>
              <span /><span /><span />
            </div>
          </div>

          {/* PROP 5: Open BUSINESS DIRECTORY booklet (front-left near Echo & Moss) */}
          <div className={styles.propDirectory}>
            <div className={styles.dirPage}>
              <div className={styles.dirHeading}>BUSINESS</div>
              <div className={styles.dirSub}>DIRECTORY</div>
              <div className={styles.dirMiniGrid}>
                <span /><span /><span /><span />
              </div>
            </div>
            <div className={styles.dirSpine} />
            <div className={styles.dirPage}>
              <div className={styles.dirMiniGrid}>
                <span /><span /><span /><span />
              </div>
              <div className={styles.dirListLines}>
                <span /><span /><span />
              </div>
            </div>
          </div>

          {/* PROP 6: Wooden clipboard with ONE CLEAR YES checklist + bold APPROVED stamp */}
          <div className={styles.propClipboard}>
            <div className={styles.clipMetal} />
            <div className={styles.clipPaper}>
              <div className={styles.clipTitle}>ONE CLEAR YES</div>
              <div className={styles.clipRow}>
                <span className={styles.clipCheck}>✓</span>
                <span className={styles.clipBar} />
              </div>
              <div className={styles.clipRow}>
                <span className={styles.clipCheck}>✓</span>
                <span className={styles.clipBar} />
              </div>
              <div className={styles.clipRow}>
                <span className={styles.clipCheck}>✓</span>
                <span className={styles.clipBarShort} />
              </div>
              <div className={styles.approvedStamp}>APPROVED ✓</div>
            </div>
          </div>

          {/* PROP 7: Small wooden rubber stamp beside clipboard & Tally */}
          <div className={styles.propStampTool}>
            <div className={styles.stampKnob} />
            <div className={styles.stampStem} />
            <div className={styles.stampBase} />
          </div>
        </div>

        {/* Wooden front edge thickness */}
        <div className={styles.tableFrontEdge} />
      </div>
    </div>
  );
}

export function TableHero({
  showHeader = true,
  theme,
  primaryCtaHref = '/signup',
  secondaryCtaHref = '#how',
  onPrimaryCta,
  onSecondaryCta,
}: TableHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<TableAgent['id'] | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Pause idle blink/breathe when scrolled off-screen or tab is hidden
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof window === 'undefined') return;

    let visible = true;
    const sync = () => setIsPaused(!visible || document.hidden);

    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting);
              sync();
            },
            { threshold: 0.05 }
          )
        : null;

    observer?.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const activeAgent = TABLE_AGENTS.find((a) => a.id === activeId) ?? null;

  return (
    <div
      className={styles.wrapper}
      data-hero-theme={theme ?? undefined}
      data-paused={isPaused ? 'true' : 'false'}
    >
      {showHeader && (
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <a href="/" className={styles.brand}>
              <span className={styles.brandMark} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                  <rect x="2" y="13" width="8" height="8" rx="2.5" fill="currentColor" />
                  <rect x="14" y="3" width="8" height="8" rx="2.5" fill="#c9491f" />
                  <path d="M9 14 L15 10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </span>
              <strong>VyapaarSetu</strong>
            </a>

            <nav className={styles.nav} aria-label="Primary navigation">
              <a href={secondaryCtaHref}>How it works</a>
              <a href="#agents">Meet the agents</a>
              <a href={primaryCtaHref} className={styles.navCta}>
                Get started
              </a>
            </nav>
          </div>
        </header>
      )}

      <div>
        <section
          ref={sectionRef}
          className={styles.hero}
          aria-labelledby="vs-table-hero-title"
        >
          <div className={styles.heroInner}>
            {/* Left column — real selectable typography */}
            <div className={styles.copyCol}>
              <p className={styles.eyebrow}>
                PERSONAL AI AGENT FOR ANY BUSINESS
              </p>

              <h1 id="vs-table-hero-title" className={styles.headline}>
                <span className={styles.headlineTop}>Ask once.</span>
                <em className={styles.headlineAccent}>Just approve.</em>
              </h1>

              <p className={styles.subhead}>
                Your team finds customers and suppliers, checks the maths,
                and brings back one clear yes.
              </p>

              <div className={styles.ctaRow}>
                {onPrimaryCta ? (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={onPrimaryCta}
                  >
                    <span>Get started</span>
                    <span aria-hidden="true">→</span>
                  </button>
                ) : (
                  <a href={primaryCtaHref} className={styles.primaryBtn}>
                    <span>Get started</span>
                    <span aria-hidden="true">→</span>
                  </a>
                )}

                {onSecondaryCta ? (
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={onSecondaryCta}
                  >
                    <span>See how it works</span>
                    <span aria-hidden="true">→</span>
                  </button>
                ) : (
                  <a href={secondaryCtaHref} className={styles.secondaryBtn}>
                    <span>See how it works</span>
                    <span aria-hidden="true">→</span>
                  </a>
                )}
              </div>

              <div className={styles.trustBlock}>
                <p className={styles.trustLine}>
                  VyapaarSetu · six specialists working both sides of your business.
                </p>
              </div>
            </div>

            {/* Right column — live HTML/CSS/SVG wooden table + exact body0–body5.webp cutouts */}
            <div className={styles.sceneCol}>
              <p className={styles.srOnly}>
                Six VyapaarSetu felt specialists gathered around one wooden
                working table with a business directory, calculator, notebooks,
                loose quote papers, and a checklist clipboard stamped Approved.
                They find customers and suppliers, verify terms and
                maths, and present one offer for your approval.
              </p>

              <div className={styles.sceneStage}>
                {/* Back row avatars behind table edge */}
                {TABLE_AGENTS.filter((a) =>
                  a.id === 'kito' || a.id === 'pico' || a.id === 'aster'
                ).map((agent) => (
                  <AgentFigure
                    key={agent.id}
                    agent={agent}
                    isSelected={activeId === agent.id}
                    onSelect={setActiveId}
                  />
                ))}

                {/* Echo mid-left behind/beside directory */}
                {TABLE_AGENTS.filter((a) => a.id === 'echo').map((agent) => (
                  <AgentFigure
                    key={agent.id}
                    agent={agent}
                    isSelected={activeId === agent.id}
                    onSelect={setActiveId}
                  />
                ))}

                {/* The wooden table & all semantic HTML/CSS/SVG props */}
                <WorkingTable />

                {/* Foreground avatars overlapping table sides/corners */}
                {TABLE_AGENTS.filter((a) => a.id === 'moss' || a.id === 'tally').map(
                  (agent) => (
                    <AgentFigure
                      key={agent.id}
                      agent={agent}
                      isSelected={activeId === agent.id}
                      onSelect={setActiveId}
                    />
                  )
                )}

                {/* Accessible live tooltip showing hovered/focused/tapped teammate */}
                <div
                  className={`${styles.roleToast} ${activeAgent ? styles.roleToastVisible : ''}`}
                  aria-live="polite"
                >
                  {activeAgent ? (
                    <>
                      <strong className={styles.toastName}>{activeAgent.name}</strong>
                      <span className={styles.toastRole}>{activeAgent.role}</span>
                      <span className={styles.toastDetail}>{activeAgent.detail}</span>
                    </>
                  ) : (
                    <span className={styles.toastHint}>
                      Hover or tap any teammate to see their role.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function AgentFigure({
  agent,
  isSelected,
  onSelect,
}: {
  agent: TableAgent;
  isSelected: boolean;
  onSelect: React.Dispatch<React.SetStateAction<TableAgent['id'] | null>>;
}) {
  return (
    <button
      type="button"
      className={`${styles.agent} ${styles[`seat_${agent.seatClass}`]} ${isSelected ? styles.agentActive : ''}`}
      style={
        {
          '--foot-pad': `${agent.bottomPadPct}%`,
          '--breathe-delay': `${agent.breatheDelaySec}s`,
          '--hover-tilt': `${agent.hoverTiltDeg}deg`,
        } as React.CSSProperties
      }
      onMouseEnter={() => onSelect(agent.id)}
      onMouseLeave={() => onSelect((prev) => (prev === agent.id ? null : prev))}
      onFocus={() => onSelect(agent.id)}
      onBlur={() => onSelect((prev) => (prev === agent.id ? null : prev))}
      onClick={() => onSelect((prev) => (prev === agent.id ? null : agent.id))}
      aria-label={`${agent.name} — ${agent.role}. ${agent.detail}`}
      aria-pressed={isSelected}
    >
      <span className={styles.agentShadow} aria-hidden="true" />
      <span className={styles.bodyWrap}>
        <img
          src={agent.bodySrc}
          alt=""
          width={512}
          height={512}
          className={styles.bodyImg}
          decoding="async"
          loading="eager"
          fetchPriority="high"
        />
        <GlossyFace
          faceCenterX={agent.faceCenterX}
          faceCenterY={agent.faceCenterY}
          mouthStyle={agent.mouthStyle}
          blinkDelaySec={agent.blinkDelaySec}
        />
      </span>
      <span className={styles.agentNameBadge}>{agent.name}</span>
    </button>
  );
}

export default TableHero;
