'use client';

import React, { useState } from 'react';
import styles from './TableHero.module.css';
import { STUDIO_AGENTS, type StudioAgent } from './studioAgents';

/* Exact table composition from Kartikey's reference (2 Jan 2027):
   Moss front-left, Echo left, Kito back-centre, Pico back-right,
   Aster right, Tally front-right, around a low wooden table. */
const PLACEMENT: Record<StudioAgent['id'], string> = {
  moss: 'agentMoss',
  echo: 'agentEcho',
  kito: 'agentKito',
  pico: 'agentPico',
  aster: 'agentAster',
  tally: 'agentTally',
};
const ORDER: StudioAgent['id'][] = ['kito', 'pico', 'aster', 'echo', 'moss', 'tally'];

function AgentFace({
  eyeCenterY,
  mouthStyle,
  blinkDelaySec,
}: Pick<StudioAgent, 'eyeCenterY' | 'mouthStyle' | 'blinkDelaySec'>) {
  return (
    <span
      className={styles.face}
      style={{ '--cy': `${eyeCenterY}%`, '--blink-delay': `${blinkDelaySec}s` } as React.CSSProperties}
      aria-hidden="true"
    >
      <span className={styles.eye} />
      <span className={styles.eye} />
      <span className={`${styles.mouth} ${styles[`mouth_${mouthStyle}`]}`} />
    </span>
  );
}

function Directory() {
  return (
    <div className={styles.directory} aria-hidden="true">
      <div className={styles.dirPageLeft}>
        <strong>BUSINESS<br />DIRECTORY</strong>
        {[0, 1, 2].map((i) => (
          <span key={i} className={styles.dirRow}><i /><b /><em /></span>
        ))}
      </div>
      <div className={styles.dirPageRight}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={styles.dirRow}><i /><b /><em /></span>
        ))}
      </div>
      <span className={styles.dirSpine} />
    </div>
  );
}

function Calculator() {
  return (
    <div className={styles.calculator} aria-hidden="true">
      <span className={styles.calcDisplay} />
      <span className={styles.calcKeys}>
        {Array.from({ length: 12 }).map((_, i) => <i key={i} />)}
      </span>
    </div>
  );
}

function Clipboard() {
  return (
    <div className={styles.clipboard} aria-hidden="true">
      <span className={styles.clip} />
      <strong>ONE CLEAR YES</strong>
      <span className={styles.clipLine} />
      <span className={styles.clipLineShort} />
      <span className={styles.approved}>APPROVED ✓</span>
      <span className={styles.stamp}><i /></span>
    </div>
  );
}

export function TableHero({ ctaHref = '/signup' }: { ctaHref?: string }) {
  const [activeId, setActiveId] = useState<StudioAgent['id'] | null>(null);
  const activeAgent = STUDIO_AGENTS.find((a) => a.id === activeId) ?? null;
  const byId = (id: StudioAgent['id']) => STUDIO_AGENTS.find((a) => a.id === id)!;

  return (
    <section className={styles.hero} aria-labelledby="vs-table-hero-title">
      <div className={styles.copyBlock}>
        <p className={styles.badge}><span className={styles.badgeDot} aria-hidden="true" />PERSONAL AI AGENT FOR ANY BUSINESS</p>
        <h1 id="vs-table-hero-title" className={styles.headline}>
          <span className={styles.headlineMain}>Ask once.</span>
          <em className={styles.headlineAccent}>Just approve.</em>
        </h1>
        <p className={styles.subcopy}>
          Your team finds customers and suppliers, checks the maths,
          and brings back one clear yes.
        </p>
        <div className={styles.ctaRow}>
          <a href={ctaHref} className={styles.ctaBtn}>
            <span>Get started</span>
            <span aria-hidden="true" className={styles.ctaArrow}>→</span>
          </a>
          <a href="#how" className={styles.secondaryBtn}>
            <span>See how it works</span>
            <span aria-hidden="true" className={styles.ctaArrow}>→</span>
          </a>
        </div>
        <p className={styles.roleReadout} aria-live="polite">
          {activeAgent ? (
            <><strong>{activeAgent.name}</strong><span> · {activeAgent.shortAction}</span></>
          ) : (
            <span>VyapaarSetu · six specialists working both sides of your business. Hover or tap a teammate.</span>
          )}
        </p>
      </div>

      <div className={styles.scene} role="group" aria-label="Six VyapaarSetu specialists around a wooden table checking a business directory, calculator, notebooks and an approved clipboard">
        <span className={styles.floorShadow} aria-hidden="true" />
        {/* table */}
        <div className={styles.table} aria-hidden="true">
          <span className={styles.tableTop} />
          <span className={styles.tableFront} />
          <span className={styles.legLeft} />
          <span className={styles.legRight} />
        </div>
        {/* props on the table */}
        <Calculator />
        <div className={styles.spiral} aria-hidden="true"><i /><i /><i /><i /></div>
        <div className={styles.notebook} aria-hidden="true">
          <span className={styles.nbLeft}><i /><i /><i /></span>
          <span className={styles.nbRight}><i /><i /><i /></span>
        </div>
        <div className={styles.paperStack} aria-hidden="true"><i /><i /><i /></div>
        <div className={styles.loosePaper} aria-hidden="true"><i /><i /><i /></div>
        <Directory />
        <div className={styles.ruler} aria-hidden="true" />
        <Clipboard />
        <div className={styles.pencil} aria-hidden="true" />
        <div className={styles.pen} aria-hidden="true" />
        <div className={styles.magnifier} aria-hidden="true"><i /></div>

        {ORDER.map((id) => {
          const agent = byId(id);
          const isSelected = activeId === agent.id;
          return (
            <button
              key={agent.id}
              type="button"
              className={`${styles.agent} ${styles[PLACEMENT[agent.id]]} ${isSelected ? styles.agentActive : ''}`}
              style={{ '--breathe-delay': `${agent.breatheDelaySec}s` } as React.CSSProperties}
              onMouseEnter={() => setActiveId(agent.id)}
              onMouseLeave={() => setActiveId(null)}
              onFocus={() => setActiveId(agent.id)}
              onBlur={() => setActiveId(null)}
              onClick={() => setActiveId((prev) => (prev === agent.id ? null : agent.id))}
              aria-label={`${agent.name} · ${agent.role}: ${agent.shortAction}`}
              aria-pressed={isSelected}
            >
              <span className={styles.contactShadow} aria-hidden="true" />
              <span className={styles.bodyWrap}>
                <img src={agent.bodySrc} alt="" width={512} height={512} className={styles.bodyImg} decoding="async" loading="eager" />
                <AgentFace eyeCenterY={agent.eyeCenterY} mouthStyle={agent.mouthStyle} blinkDelaySec={agent.blinkDelaySec} />
              </span>
              <span className={styles.agentName} aria-hidden="true">{agent.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default TableHero;
