'use client';

import React, { useState } from 'react';
import styles from './StudioLedgeHero.module.css';
import { STUDIO_AGENTS, type StudioAgent } from './studioAgents';

export interface StudioLedgeHeroProps {
  /** Primary headline line 1 */
  headline?: string;
  /** Burnt-orange italic serif accent line 2 */
  headlineAccent?: string;
  /** CTA label */
  ctaLabel?: string;
  /** Optional click handler; if omitted, renders a standard link to ctaHref */
  onStart?: () => void;
  ctaHref?: string;
  /** Fallback static lineup image when needed */
  staticFallbackSrc?: string;
  useStaticFallback?: boolean;
}

function AgentFace({
  eyeCenterY,
  mouthStyle,
  blinkDelaySec,
}: Pick<StudioAgent, 'eyeCenterY' | 'mouthStyle' | 'blinkDelaySec'>) {
  return (
    <span
      className={styles.face}
      style={
        {
          '--cy': `${eyeCenterY}%`,
          '--blink-delay': `${blinkDelaySec}s`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      <span className={styles.eye} />
      <span className={styles.eye} />
      <span className={`${styles.mouth} ${styles[`mouth_${mouthStyle}`]}`} />
    </span>
  );
}

export function StudioLedgeHero({
  headline = 'Your personal business team.',
  headlineAccent = 'Ready for your yes.',
  ctaLabel = 'Get started',
  onStart,
  ctaHref = '#start',
  staticFallbackSrc = '/team.webp',
  useStaticFallback = false,
}: StudioLedgeHeroProps) {
  const [activeId, setActiveId] = useState<StudioAgent['id'] | null>(null);
  const activeAgent = STUDIO_AGENTS.find((a) => a.id === activeId) ?? null;

  return (
    <section className={styles.hero} aria-labelledby="vs-studio-hero-title">
      <div className={styles.copyBlock}>
        <h1 id="vs-studio-hero-title" className={styles.headline}>
          <span className={styles.headlineMain}>{headline}</span>
          <em className={styles.headlineAccent}>{headlineAccent}</em>
        </h1>

        <div className={styles.ctaWrap}>
          {onStart ? (
            <button type="button" className={styles.ctaBtn} onClick={onStart}>
              <span>{ctaLabel}</span>
              <span aria-hidden="true" className={styles.ctaArrow}>→</span>
            </button>
          ) : (
            <a href={ctaHref} className={styles.ctaBtn}>
              <span>{ctaLabel}</span>
              <span aria-hidden="true" className={styles.ctaArrow}>→</span>
            </a>
          )}
        </div>
      </div>

      {useStaticFallback ? (
        <figure className={styles.fallbackWrap}>
          <img
            src={staticFallbackSrc}
            alt="Six VyapaarSetu felt specialists standing side by side: Echo, Pico, Kito, Moss, Aster, and Tally."
            className={styles.fallbackImg}
            width={1200}
            height={520}
          />
          <figcaption className={styles.fallbackCaption}>
            Echo, Pico, Kito, Moss, Aster, and Tally · six specialists, one team.
          </figcaption>
        </figure>
      ) : (
        <div className={styles.stage}>
          <div
            className={styles.ledgeScene}
            role="group"
            aria-label="VyapaarSetu agent lineup standing on a warm oak shelf"
          >
            {/* Tiny bundle of twine-tied kraft envelopes at the left edge */}
            <div className={styles.envelopeBundle} aria-hidden="true">
              <span className={styles.envCardBack} />
              <span className={styles.envCardTop}>
                <span className={styles.envTwine} />
              </span>
            </div>

            {/* Tiny folded cream quote card resting in front of Kito */}
            <div className={styles.quoteTent} aria-hidden="true">
              <span className={styles.quoteTentFront} />
              <span className={styles.quoteTentBack} />
            </div>

            {/* Six exact felt teammates */}
            <div className={styles.crewRow}>
              {STUDIO_AGENTS.map((agent) => {
                const isSelected = activeId === agent.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    className={`${styles.agent} ${agent.isLead ? styles.agentLead : ''} ${isSelected ? styles.agentActive : ''}`}
                    style={
                      {
                        '--breathe-delay': `${agent.breatheDelaySec}s`,
                      } as React.CSSProperties
                    }
                    onMouseEnter={() => setActiveId(agent.id)}
                    onMouseLeave={() => setActiveId(null)}
                    onFocus={() => setActiveId(agent.id)}
                    onBlur={() => setActiveId(null)}
                    onClick={() =>
                      setActiveId((prev) => (prev === agent.id ? null : agent.id))
                    }
                    aria-label={`${agent.name} · ${agent.role}: ${agent.shortAction}`}
                    aria-pressed={isSelected}
                  >
                    <span className={styles.contactShadow} aria-hidden="true" />
                    <span className={styles.bodyWrap}>
                      <img
                        src={agent.bodySrc}
                        alt=""
                        width={512}
                        height={512}
                        className={styles.bodyImg}
                        decoding="async"
                        loading="eager"
                      />
                      <AgentFace
                        eyeCenterY={agent.eyeCenterY}
                        mouthStyle={agent.mouthStyle}
                        blinkDelaySec={agent.blinkDelaySec}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Warm solid oak ledge (zero CSS gradients) */}
            <div className={styles.oakLedge} aria-hidden="true">
              <div className={styles.oakTop} />
              <div className={styles.oakFront}>
                <svg
                  className={styles.oakGrain}
                  viewBox="0 0 1200 32"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    d="M0 9 C180 6, 360 12, 560 8 C780 5, 990 11, 1200 7"
                    stroke="#b59265"
                    strokeWidth="1.2"
                    fill="none"
                  />
                  <path
                    d="M0 20 C240 23, 480 17, 740 21 C960 24, 1090 18, 1200 21"
                    stroke="#aa875b"
                    strokeWidth="1"
                    fill="none"
                  />
                </svg>
              </div>
              <div className={styles.oakShadow} />
            </div>

            {/* Name row directly below the oak ledge */}
            <div className={styles.labelsRow} aria-hidden="true">
              {STUDIO_AGENTS.map((agent) => {
                const isSelected = activeId === agent.id;
                return (
                  <span
                    key={agent.id}
                    className={`${styles.agentLabel} ${agent.isLead ? styles.agentLabelLead : ''} ${isSelected ? styles.agentLabelActive : ''}`}
                  >
                    {agent.name}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Subtle single-line role readout when hovering, focusing, or tapping a teammate */}
          <p className={styles.roleReadout} aria-live="polite">
            {activeAgent ? (
              <>
                <strong className={styles.roleName}>{activeAgent.name}</strong>
                <span className={styles.roleSep}> · </span>
                <span>{activeAgent.shortAction}</span>
              </>
            ) : (
              <span className={styles.roleHint}>
                Works for any business. Hover or tap a teammate to see what they handle.
              </span>
            )}
          </p>
        </div>
      )}
    </section>
  );
}

export default StudioLedgeHero;
