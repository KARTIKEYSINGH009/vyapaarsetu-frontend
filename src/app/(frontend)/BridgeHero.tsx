'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './BridgeHero.module.css'

export interface BridgeAgentSpec {
  id: 'echo' | 'pico' | 'kito' | 'moss' | 'aster' | 'tally'
  name: string
  role: string
  shortJob: string
  src: string
  alt: string
  priority?: boolean
  /**
   * Percentage coordinates inside the square agent frame for eyelid overlays.
   * Static .webp files are NOT rigged — these felt-colored lids animate scaleY.
   * Aster's right eye is already winking in Aster.webp, so only her left eye blinks.
   */
  eyes: Array<{ left: string; top: string; width: string; height: string; rotate?: string }>
  lidColor: string
  lidShadow: string
  /** Staggered timing values (seconds) so motion feels alive, never synchronized. */
  breatheDur: string
  breatheDelay: string
  blinkDur: string
  blinkDelay: string
  enterDelay: string
  /** Vertical arch offset on desktop (% of bridge height). */
  archY: string
  /** Initial huddle offset from final slot during the opening cluster beat. */
  clusterX: string
  clusterY: string
  /** Bottom crop mask (%) to tuck visible cutout/inpaint patches behind the felt rail. */
  tuckPx: number
}

/**
 * Exact agent names & roles matching Dhyey's repo + VyapaarSetu Business Bridge.
 * Zero renames, zero additions.
 */
export const BRIDGE_AGENTS: readonly BridgeAgentSpec[] = [
  {
    id: 'echo',
    name: 'Echo',
    role: 'Finds customers & suppliers',
    shortJob: 'Finds the right people on both sides',
    src: '/agents/Echo.webp',
    alt: 'Echo, blue felt character with headphones who finds suppliers and customers',
    priority: true,
    eyes: [
      { left: '34.5%', top: '42.5%', width: '10.5%', height: '10.5%' },
      { left: '64.5%', top: '34.5%', width: '10.5%', height: '10.5%' },
    ],
    lidColor: '#7eb2de',
    lidShadow: '#5b8fb9',
    breatheDur: '4.1s',
    breatheDelay: '-0.6s',
    blinkDur: '5.3s',
    blinkDelay: '0.8s',
    enterDelay: '0.18s',
    archY: '4px',
    clusterX: '92px',
    clusterY: '-14px',
    tuckPx: 3,
  },
  {
    id: 'pico',
    name: 'Pico',
    role: 'Drafts & follows up',
    shortJob: 'Writes outreach; never sends without you',
    src: '/agents/Pico.webp',
    alt: 'Pico, coral felt chick holding a pencil who drafts messages and follow-ups',
    eyes: [
      { left: '42.5%', top: '33.0%', width: '9.5%', height: '9.5%' },
      { left: '70.5%', top: '28.5%', width: '9.0%', height: '9.0%' },
    ],
    lidColor: '#f3a18d',
    lidShadow: '#d9816c',
    breatheDur: '3.6s',
    breatheDelay: '-1.4s',
    blinkDur: '4.4s',
    blinkDelay: '1.9s',
    enterDelay: '0.32s',
    archY: '2px',
    clusterX: '48px',
    clusterY: '14px',
    tuckPx: 3,
  },
  {
    id: 'kito',
    name: 'Kito',
    role: 'Runs your team',
    shortJob: 'Listens once, confirms numbers, coordinates',
    src: '/agents/Kito.webp',
    alt: 'Kito, cream felt character in an orange knit beanie who runs the team',
    priority: true,
    eyes: [
      { left: '35.5%', top: '48.0%', width: '9.0%', height: '9.0%' },
      { left: '61.5%', top: '50.5%', width: '9.0%', height: '9.0%' },
    ],
    lidColor: '#f3e6cf',
    lidShadow: '#d8c5a5',
    breatheDur: '4.5s',
    breatheDelay: '-2.1s',
    blinkDur: '6.1s',
    blinkDelay: '2.7s',
    enterDelay: '0.06s',
    archY: '-4px',
    clusterX: '10px',
    clusterY: '-18px',
    tuckPx: 5,
  },
  {
    id: 'moss',
    name: 'Moss',
    role: 'Connects both sides',
    shortJob: 'Connects supply with demand',
    src: '/agents/Moss.webp',
    alt: 'Moss, soft green felt sprout who connects supply with demand',
    eyes: [
      { left: '32.5%', top: '47.5%', width: '9.0%', height: '9.0%' },
      { left: '58.0%', top: '44.5%', width: '9.0%', height: '9.0%' },
    ],
    lidColor: '#c3d991',
    lidShadow: '#9db76b',
    breatheDur: '3.9s',
    breatheDelay: '-0.9s',
    blinkDur: '4.9s',
    blinkDelay: '3.4s',
    enterDelay: '0.44s',
    archY: '-4px',
    clusterX: '-18px',
    clusterY: '16px',
    tuckPx: 3,
  },
  {
    id: 'aster',
    name: 'Aster',
    role: 'Blocks hidden costs',
    shortJob: 'Blocks hidden costs and unsafe deals',
    src: '/agents/Aster.webp',
    alt: 'Aster, yellow felt star wearing a red knit scarf who blocks hidden costs and risk',
    eyes: [
      // Right eye is already winking (<) in Aster.webp — blink ONLY the left eye.
      { left: '31.5%', top: '36.5%', width: '9.5%', height: '9.5%' },
    ],
    lidColor: '#f6cb5b',
    lidShadow: '#d9ab38',
    breatheDur: '3.8s',
    breatheDelay: '-1.8s',
    blinkDur: '5.7s',
    blinkDelay: '1.2s',
    enterDelay: '0.26s',
    archY: '2px',
    clusterX: '-56px',
    clusterY: '14px',
    tuckPx: 3,
  },
  {
    id: 'tally',
    name: 'Tally',
    role: 'Checks the maths',
    shortJob: 'Checks prices, margins and full costs',
    src: '/agents/Tally.webp',
    alt: 'Tally, brown felt bear with glasses and calculator who checks every number',
    priority: true,
    eyes: [
      { left: '30.0%', top: '33.5%', width: '9.0%', height: '9.0%' },
      { left: '53.0%', top: '37.0%', width: '9.0%', height: '9.0%' },
    ],
    lidColor: '#9e6238',
    lidShadow: '#7b4825',
    breatheDur: '4.3s',
    breatheDelay: '-2.6s',
    blinkDur: '5.0s',
    blinkDelay: '4.1s',
    enterDelay: '0.38s',
    archY: '4px',
    clusterX: '-96px',
    clusterY: '-12px',
    tuckPx: 3,
  },
] as const

interface BridgeHeroProps {
  /** Override base path if assets are placed somewhere other than /agents */
  assetBasePath?: string
  /** Optional className to fit the existing hero slot without changing layout */
  className?: string
}

export default function BridgeHero({ assetBasePath = '/agents', className = '' }: BridgeHeroProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [failed, setFailed] = useState<Record<string, boolean>>({})
  const [paused, setPaused] = useState(false)
  const [runKey, setRunKey] = useState(0)

  // Pause CSS animations when off-screen or tab hidden to save battery & frame budget.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    let inView = true
    const sync = () => setPaused(!inView || document.visibilityState === 'hidden')

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting)
        sync()
      },
      { threshold: 0.1 }
    )
    io.observe(el)
    document.addEventListener('visibilitychange', sync)

    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  // Dismiss tooltip on outside click or Escape for touch & keyboard users.
  useEffect(() => {
    if (!activeId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveId(null)
    }
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setActiveId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onDocClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onDocClick)
    }
  }, [activeId])

  const toggleAgent = (id: string) => {
    setActiveId((prev) => (prev === id ? null : id))
  }

  return (
    <div
      ref={rootRef}
      key={runKey}
      className={`${styles.stage} ${paused ? styles.paused : ''} ${className}`}
      role="img"
      aria-label="Warm market bridge scene: small-business makers and suppliers on the left are physically connected to customers and partners on the right by six felt AI teammates—Echo, Pico, Kito, Moss, Aster, and Tally—linking arms to form the bridge. Requests cross left and goods cross right."
    >
      <span className={styles.srOnly}>
        VyapaarSetu connects supply on the left (makers, sellers, workshops) with demand on the right
        (customers and partners). Six teammates form the bridge: Echo finds customers and suppliers,
        Pico drafts and follows up, Kito runs your team, Moss connects both sides, Aster blocks hidden
        costs and risk, and Tally checks the maths.
      </span>

      {/* Subtle warm backdrop ground + street line (daylight warm in light mode, lamp-lit warm in dark mode) */}
      <div className={styles.backdrop} aria-hidden="true">
        <div className={styles.warmHorizon} />
        <div className={styles.groundBand} />
      </div>

      {/* Main 3-column scene: Supply | 6-Agent Bridge | Demand */}
      <div className={styles.sceneGrid}>
        {/* LEFT: SUPPLY SIDE (generic makers/sellers/workshops — zero single-trade lock-in) */}
        <div className={`${styles.bank} ${styles.supplyBank}`} aria-hidden="true">
          <div className={styles.bankReaction}>
            <span className={styles.reactionPill}>Matched</span>
          </div>
          <svg viewBox="0 0 150 140" className={styles.peopleSvg} focusable="false">
            {/* Soft contact shadow */}
            <ellipse cx="76" cy="128" rx="58" ry="8" className={styles.svgShadow} />
            {/* Maker 1: workshop/craft owner holding folded cloth/goods */}
            <g className={styles.personA}>
              <rect x="24" y="64" width="38" height="48" rx="14" className={styles.tunicTerracotta} />
              <circle cx="43" cy="46" r="15" className={styles.skinWarm} />
              <path d="M29 44c2-11 26-12 28 0-4-4-24-4-28 0z" className={styles.hairInk} />
              {/* Folded cloth bundle */}
              <rect x="30" y="76" width="28" height="14" rx="4" className={styles.goodsCloth} />
              <line x1="30" y1="83" x2="58" y2="83" className={styles.goodsLine} />
              {/* Simple legs */}
              <rect x="34" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
              <rect x="46" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
            </g>
            {/* Maker 2: baker/seller with small tied box */}
            <g className={styles.personB}>
              <rect x="78" y="60" width="40" height="52" rx="15" className={styles.tunicSage} />
              <circle cx="98" cy="42" r="15" className={styles.skinMid} />
              <path d="M84 39c4-11 24-11 28 0-6-3-22-3-28 0z" className={styles.hairInk} />
              {/* Tied craft box */}
              <rect x="85" y="74" width="26" height="19" rx="3" className={styles.goodsBox} />
              <line x1="98" y1="74" x2="98" y2="93" className={styles.goodsTwine} />
              <rect x="88" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
              <rect x="101" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
            </g>
            {/* Market curb anchor */}
            <rect x="12" y="122" width="128" height="10" rx="5" className={styles.curbBlock} />
          </svg>
          <span className={styles.bankLabel}>Supply</span>
          <span className={styles.bankSub}>Makers &amp; sellers</span>
        </div>

        {/* CENTER: THE SIX AGENTS LITERALLY FORMING THE BRIDGE */}
        <div className={styles.bridgeSpan}>
          {/* Hand-stitched twine/arm links connecting curb <-> Echo <-> Pico <-> Kito <-> Moss <-> Aster <-> Tally <-> curb */}
          <svg
            viewBox="0 0 600 120"
            preserveAspectRatio="none"
            className={styles.bridgeCordSvg}
            aria-hidden="true"
          >
            {/* Lower structural felt arch connecting both curbs */}
            <path
              d="M 4 96 Q 300 44 596 96"
              className={styles.archBase}
              pathLength="100"
            />
            {/* Hand-linked stitch rope through the agents' arms */}
            <path
              d="M 4 82 C 80 78, 130 62, 200 58 C 260 54, 340 54, 400 58 C 470 62, 520 78, 596 82"
              className={styles.archStitch}
              pathLength="100"
            />
          </svg>

          {/* Two-way crossing tokens */}
          <div className={styles.trafficLane} aria-hidden="true">
            {/* Need / request traveling Right -> Left */}
            <div className={styles.tokenNeed}>
              <span className={styles.tokenDot} />
              <span>Need</span>
            </div>
            {/* Match / goods / thanks traveling Left -> Right */}
            <div className={styles.tokenGoods}>
              <span className={styles.tokenDotGoods} />
              <span>Match</span>
            </div>
          </div>

          {/* The six felt teammates */}
          <div className={styles.agentsRow}>
            {BRIDGE_AGENTS.map((agent) => {
              const isOpen = activeId === agent.id
              return (
                <div
                  key={agent.id}
                  className={styles.agentSlot}
                  style={
                    {
                      '--arch-y': agent.archY,
                      '--cluster-x': agent.clusterX,
                      '--cluster-y': agent.clusterY,
                      '--enter-delay': agent.enterDelay,
                      '--breathe-dur': agent.breatheDur,
                      '--breathe-delay': agent.breatheDelay,
                    } as React.CSSProperties
                  }
                >
                  <button
                    type="button"
                    className={`${styles.agentButton} ${isOpen ? styles.agentActive : ''}`}
                    aria-label={`${agent.name}: ${agent.role}. ${agent.shortJob}`}
                    aria-expanded={isOpen}
                    onMouseEnter={() => setActiveId(agent.id)}
                    onMouseLeave={() => setActiveId((prev) => (prev === agent.id ? null : prev))}
                    onFocus={() => setActiveId(agent.id)}
                    onBlur={() => setActiveId((prev) => (prev === agent.id ? null : prev))}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleAgent(agent.id)
                    }}
                  >
                    <span className={styles.agentSprite}>
                      {failed[agent.id] ? (
                        <span className={styles.fallbackBadge}>{agent.name[0]}</span>
                      ) : (
                        <>
                          <img
                            src={`${assetBasePath}/${agent.id.charAt(0).toUpperCase()}${agent.id.slice(1)}.webp`}
                            alt={agent.alt}
                            width={140}
                            height={140}
                            loading="eager"
                            decoding="async"
                            fetchPriority={agent.priority ? 'high' : 'auto'}
                            className={styles.agentImg}
                            style={{ transform: `translateY(${agent.tuckPx}%)` }}
                            onError={() => setFailed((prev) => ({ ...prev, [agent.id]: true }))}
                          />
                          {/* Eyelid overlays — honest felt blink on static .webp cutouts */}
                          {agent.eyes.map((eye, idx) => (
                            <span
                              key={idx}
                              aria-hidden="true"
                              className={styles.eyelid}
                              style={
                                {
                                  left: eye.left,
                                  top: `calc(${eye.top} + ${agent.tuckPx * 0.65}%)`,
                                  width: eye.width,
                                  height: eye.height,
                                  backgroundColor: agent.lidColor,
                                  borderBottomColor: agent.lidShadow,
                                  '--blink-dur': agent.blinkDur,
                                  '--blink-delay': agent.blinkDelay,
                                } as React.CSSProperties
                              }
                            />
                          ))}
                        </>
                      )}
                    </span>

                    {/* Soft contact shadow anchored on the felt deck */}
                    <span className={styles.agentShadow} aria-hidden="true" />
                    {/* Agent name always legible without hover */}
                    <span className={styles.agentLabel}>{agent.name}</span>
                  </button>

                  {/* Role tooltip on hover / keyboard focus / mobile tap */}
                  <div
                    role="tooltip"
                    className={`${styles.tooltip} ${isOpen ? styles.tooltipVisible : ''}`}
                  >
                    <strong>{agent.name}</strong>
                    <span>{agent.role}</span>
                    <small>{agent.shortJob}</small>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Stitched felt parapet rail — completes the bridge visually AND naturally tucks lower cutout patches on Echo, Kito, and Tally */}
          <div className={styles.bridgeRail} aria-hidden="true">
            <span className={styles.railStitch} />
            <span className={styles.directionHint}>
              <span>← Requests</span>
              <span>Matches &amp; goods →</span>
            </span>
          </div>
        </div>

        {/* RIGHT: DEMAND SIDE (customers & partners) */}
        <div className={`${styles.bank} ${styles.demandBank}`} aria-hidden="true">
          <div className={styles.bankReaction}>
            <span className={styles.reactionPill}>Received</span>
          </div>
          <svg viewBox="0 0 150 140" className={styles.peopleSvg} focusable="false">
            <ellipse cx="74" cy="128" rx="58" ry="8" className={styles.svgShadow} />
            {/* Customer 1: reaching to receive */}
            <g className={styles.personC}>
              <rect x="30" y="62" width="38" height="50" rx="14" className={styles.tunicOchre} />
              <circle cx="49" cy="44" r="15" className={styles.skinMid} />
              <path d="M35 42c2-11 26-11 28 0-6-4-22-4-28 0z" className={styles.hairInk} />
              {/* Tote bag / note */}
              <rect x="36" y="76" width="22" height="20" rx="4" className={styles.goodsBag} />
              <path d="M40 76v-4a7 7 0 0 1 14 0v4" fill="none" className={styles.goodsTwine} strokeWidth="2.5" />
              <rect x="39" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
              <rect x="51" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
            </g>
            {/* Customer 2: partner waving */}
            <g className={styles.personD}>
              <rect x="82" y="64" width="38" height="48" rx="14" className={styles.tunicClay} />
              <circle cx="101" cy="46" r="15" className={styles.skinWarm} />
              <path d="M87 43c3-11 25-11 28 0-6-3-22-3-28 0z" className={styles.hairInk} />
              {/* Waving hand */}
              <path d="M118 76c8-8 10-16 8-20" fill="none" strokeWidth="6" strokeLinecap="round" className={styles.skinWarmStroke} />
              <rect x="91" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
              <rect x="103" y="109" width="7" height="18" rx="3.5" className={styles.trousersInk} />
            </g>
            <rect x="10" y="122" width="128" height="10" rx="5" className={styles.curbBlock} />
          </svg>
          <span className={styles.bankLabel}>Demand</span>
          <span className={styles.bankSub}>Customers &amp; partners</span>
        </div>
      </div>

      {/* Subtle replay trigger — story runs once cleanly and settles to calm idle */}
      <button
        type="button"
        className={styles.replayBtn}
        onClick={() => setRunKey((k) => k + 1)}
        aria-label="Replay bridge story"
      >
        Replay story
      </button>
    </div>
  )
}
