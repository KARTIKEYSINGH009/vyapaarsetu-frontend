'use client';

import React, { useEffect, useRef, useState } from 'react';
import styles from './TableHero.module.css';
import {
  AGENT_LAYERS,
  PROP_LAYERS,
  TABLE_LAYER,
  type AgentLayerConfig,
} from './sceneConfig';

export interface TableHeroProps {
  showHeader?: boolean;
  showFooter?: boolean;
  theme?: 'light' | 'dark';
  primaryCtaHref?: string;
  secondaryCtaHref?: string;
  onPrimaryCta?: () => void;
  onSecondaryCta?: () => void;
}

function GlossyEyes({
  faceCenterX,
  faceCenterY,
  mouthStyle,
  blinkDelaySec,
}: Pick<AgentLayerConfig, 'faceCenterX' | 'faceCenterY' | 'mouthStyle' | 'blinkDelaySec'>) {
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

export function TableHero({
  showHeader = true,
  showFooter = true,
  theme,
  primaryCtaHref = '#start',
  secondaryCtaHref = '#how-it-works',
  onPrimaryCta,
  onSecondaryCta,
}: TableHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<AgentLayerConfig['id'] | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: nx * 10, y: ny * 7 });
  };

  const resetParallax = () => setParallax({ x: 0, y: 0 });
  const activeAgent = AGENT_LAYERS.find((a) => a.id === activeId) ?? null;

  return (
    <div
      className={styles.root}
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

      <main>
        <section ref={sectionRef} className={styles.hero} aria-labelledby="vs-photo-hero-title">
          <div className={styles.heroInner}>
            <div className={styles.copyCol}>
              <p className={styles.eyebrow}>
                PERSONAL AI AGENT FOR ANY BUSINESS
              </p>
              <h1 id="vs-photo-hero-title" className={styles.headline}>
                <span className={styles.headlineTop}>Ask once.</span>
                <em className={styles.headlineAccent}>Just approve.</em>
              </h1>
              <p className={styles.subhead}>
                Your team finds customers and suppliers, checks the maths, and
                brings back one clear yes.
              </p>

              <div className={styles.ctaRow}>
                {onPrimaryCta ? (
                  <button type="button" className={styles.primaryBtn} onClick={onPrimaryCta}>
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
                  <button type="button" className={styles.secondaryBtn} onClick={onSecondaryCta}>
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

              <div className={styles.honestNote}>
                <p>VyapaarSetu · six specialists working both sides of your business.</p>
              </div>
            </div>

            <div className={styles.sceneCol}>
              <p className={styles.srOnly}>
                Photographic miniature diorama of six VyapaarSetu felt agents
                gathered around an oak working table with a business directory,
                calculator, ruled notebook, twine-tied envelopes, loose quote
                sheets, magnifying glass, stoneware mug, clipboard stamped
                Approved, and turned-wood rubber stamp.
              </p>

              <div
                className={styles.stage}
                onPointerMove={handlePointerMove}
                onPointerLeave={resetParallax}
              >
                {/* Soft directional floor shadow under the oak table */}
                <div className={styles.floorShadow} aria-hidden="true" />

                {/* Photographic oak table layer */}
                <img
                  src={TABLE_LAYER.src}
                  alt=""
                  width={870}
                  height={448}
                  className={styles.tableImg}
                  style={{
                    left: `${TABLE_LAYER.cx}%`,
                    top: `${TABLE_LAYER.cy}%`,
                    width: `${TABLE_LAYER.widthPct}%`,
                    zIndex: TABLE_LAYER.zIndex,
                    transform: `translate(-50%, -50%) translate3d(${parallax.x * TABLE_LAYER.parallaxDepth}px, ${parallax.y * TABLE_LAYER.parallaxDepth}px, 0)`,
                  }}
                  decoding="async"
                  loading="eager"
                  fetchPriority="high"
                  aria-hidden="true"
                />

                {/* Individual photographic prop layers on the oak tabletop */}
                {PROP_LAYERS.map((prop) => (
                  <div
                    key={prop.id}
                    className={styles.propLayer}
                    style={{
                      left: `${prop.cx}%`,
                      top: `${prop.cy}%`,
                      width: `${prop.widthPct}%`,
                      zIndex: prop.zIndex,
                      transform: `translate(-50%, -50%) translate3d(${parallax.x * prop.parallaxDepth}px, ${parallax.y * prop.parallaxDepth}px, 0) rotate(${prop.rotateDeg}deg)`,
                    }}
                    title={prop.label}
                    aria-hidden="true"
                  >
                    <img
                      src={prop.src}
                      alt=""
                      className={styles.propImg}
                      decoding="async"
                      loading="eager"
                    />
                  </div>
                ))}

                {/* Exact six felt agent layers with true table occlusion */}
                {AGENT_LAYERS.map((agent) => {
                  const isSelected = activeId === agent.id;
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      className={`${styles.agent} ${isSelected ? styles.agentActive : ''}`}
                      style={
                        {
                          left: `${agent.cx}%`,
                          top: `${agent.cy}%`,
                          width: `${agent.widthPct}%`,
                          zIndex: isSelected ? 24 : agent.zIndex,
                          '--px': `${parallax.x * agent.parallaxDepth}px`,
                          '--py': `${parallax.y * agent.parallaxDepth}px`,
                          '--hover-tilt': `${agent.hoverTiltDeg}deg`,
                          '--breathe-delay': `${agent.breatheDelaySec}s`,
                        } as React.CSSProperties
                      }
                      onMouseEnter={() => setActiveId(agent.id)}
                      onMouseLeave={() => setActiveId((prev) => (prev === agent.id ? null : prev))}
                      onFocus={() => setActiveId(agent.id)}
                      onBlur={() => setActiveId((prev) => (prev === agent.id ? null : prev))}
                      onClick={() => setActiveId((prev) => (prev === agent.id ? null : agent.id))}
                      aria-label={`${agent.name} · ${agent.role}. ${agent.detail}`}
                      aria-pressed={isSelected}
                    >
                      <span className={styles.agentInner}>
                        <img
                          src={agent.src}
                          alt=""
                          width={512}
                          height={512}
                          className={styles.agentImg}
                          decoding="async"
                          loading="eager"
                          fetchPriority="high"
                        />
                        <GlossyEyes
                          faceCenterX={agent.faceCenterX}
                          faceCenterY={agent.faceCenterY}
                          mouthStyle={agent.mouthStyle}
                          blinkDelaySec={agent.blinkDelaySec}
                        />
                      </span>
                      <span className={styles.nameBadge}>{agent.name}</span>
                    </button>
                  );
                })}

                {/* Calm bottom role caption bar */}
                <div className={styles.roleBar} aria-live="polite">
                  {activeAgent ? (
                    <>
                      <strong className={styles.roleName}>{activeAgent.name}</strong>
                      <span className={styles.roleTitle}>{activeAgent.role}</span>
                      <span className={styles.roleDetail}>{activeAgent.detail}</span>
                    </>
                  ) : (
                    <span className={styles.roleHint}>
                      Hover or tap any teammate to see their role.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {showFooter && (
        <footer className={styles.footer}>
          <div className={styles.footerInner}>
            <span className={styles.footerBrand}>VyapaarSetu</span>
            <span className={styles.footerMeta}>
              Personal AI business team · Built for suppliers and customers
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}

export default TableHero;
