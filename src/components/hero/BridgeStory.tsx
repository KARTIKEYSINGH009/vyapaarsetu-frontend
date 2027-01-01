'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { BRIDGE_STORY_AGENTS, STORY_BEATS, type AgentId } from './bridgeAgents'
import styles from './BridgeStory.module.css'

interface BridgeStoryProps {
  /** Keep default '' so assets resolve to /body0.webp .. /body5.webp directly */
  assetBasePath?: string
  /** Optional className to slot inside Home.tsx without layout shift */
  className?: string
}

/**
 * Moves a DOM token along a real SVG path via native getPointAtLength().
 * Uses GSAP core already installed in vyapaarsetu-frontend (no paid Club plugins).
 */
function placeAlongPath(
  el: HTMLElement | null,
  path: SVGPathElement | null,
  progress: number,
  svgWidth: number,
  svgHeight: number,
  containerWidth: number,
  containerHeight: number
) {
  if (!el || !path) return
  const len = path.getTotalLength()
  const pt = path.getPointAtLength(len * Math.max(0, Math.min(1, progress)))
  gsap.set(el, {
    x: (pt.x / svgWidth) * containerWidth,
    y: (pt.y / svgHeight) * containerHeight,
    xPercent: -50,
    yPercent: -50,
  })
}

export default function BridgeStory({ assetBasePath = '', className = '' }: BridgeStoryProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const bridgeRef = useRef<HTMLDivElement | null>(null)
  const archPathRef = useRef<SVGPathElement | null>(null)
  const upperPathRef = useRef<SVGPathElement | null>(null)
  const lowerPathRef = useRef<SVGPathElement | null>(null)
  const orderTokenRef = useRef<HTMLDivElement | null>(null)
  const goodsTokenRef = useRef<HTMLDivElement | null>(null)
  const payTokenRef = useRef<HTMLDivElement | null>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  const [beat, setBeat] = useState<number>(1)
  const [hoveredId, setHoveredId] = useState<AgentId | null>(null)
  const [failed, setFailed] = useState<Record<string, boolean>>({})
  const [reduced, setReduced] = useState(false)
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Dismiss tooltip on outside tap or Escape
  useEffect(() => {
    if (!hoveredId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHoveredId(null)
    }
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setHoveredId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
    }
  }, [hoveredId])

  // Main GSAP timeline — StrictMode-safe via gsap.context(), pauses off-screen & hidden tab.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    if (reduced) {
      setBeat(9)
      setSettled(true)
      return
    }

    const idleAnimations: gsap.core.Animation[] = []
    const ctx = gsap.context(() => {
      const box = () => {
        const b = bridgeRef.current?.getBoundingClientRect()
        return { w: b?.width ?? 640, h: b?.height ?? 140 }
      }

      // 1. Living idle: base-pivoted breathing + real vector eye blinking (body0..body5 are clean faceless RGBA bodies)
      BRIDGE_STORY_AGENTS.forEach((agent) => {
        idleAnimations.push(gsap.to(`[data-sprite="${agent.id}"]`, {
          scaleY: 1.035,
          scaleX: 0.982,
          duration: agent.breatheDur / 2,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
        }))

        const eyes = gsap.utils.toArray<HTMLElement>(`[data-eye="${agent.id}"]`)
        if (eyes.length) {
          idleAnimations.push(
            gsap
              .timeline({ repeat: -1, delay: agent.blinkDelay, repeatDelay: agent.blinkRepeatDelay })
              .to(eyes, { scaleY: 0.14, duration: 0.07, ease: 'power2.in' })
              .to(eyes, { scaleY: 1, duration: 0.11, ease: 'power2.out' })
          )
        }
      })

      // 2. Prepare SVG stroke lengths (no DrawSVG plugin required)
      const arch = archPathRef.current
      const upper = upperPathRef.current
      const lower = lowerPathRef.current
      if (arch) {
        const len = arch.getTotalLength()
        gsap.set(arch, { strokeDasharray: len, strokeDashoffset: len })
      }
      if (upper) {
        const len = upper.getTotalLength()
        gsap.set(upper, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 })
      }
      if (lower) {
        const len = lower.getTotalLength()
        gsap.set(lower, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 })
      }

      // Initial huddle (tightly grouped like the reference crew, never overlapping faces/accessories)
      const huddle: Record<AgentId, { x: number; y: number }> = {
        echo: { x: 64, y: 0 },
        moss: { x: 36, y: 0 },
        pico: { x: 14, y: 0 },
        tally: { x: -12, y: 0 },
        aster: { x: -34, y: 0 },
        kito: { x: -62, y: 0 },
      }
      BRIDGE_STORY_AGENTS.forEach((a) => {
        gsap.set(`[data-slot="${a.id}"]`, { x: huddle[a.id].x, y: huddle[a.id].y, scale: 0.96 })
      })

      gsap.set('[data-panel]', { autoAlpha: 0, y: 8, scale: 0.97 })
      gsap.set('[data-scan]', { scaleX: 0, opacity: 0 })
      gsap.set('[data-draft-line]', { autoAlpha: 0, x: -6 })
      gsap.set('[data-hidden-fee]', { autoAlpha: 0, y: -6 })
      gsap.set('[data-strike]', { scaleX: 0 })
      gsap.set('[data-blocked-stamp]', { autoAlpha: 0, scale: 1.4, rotate: -10 })
      gsap.set('[data-total-clean]', { autoAlpha: 0 })
      gsap.set('[data-approved-badge]', { autoAlpha: 0, scale: 0.7 })
      gsap.set('[data-bank-badge]', { autoAlpha: 0, y: 6 })
      gsap.set([orderTokenRef.current, goodsTokenRef.current, payTokenRef.current], { autoAlpha: 0 })

      const tl = gsap.timeline({
        onComplete: () => setSettled(true),
      })
      timelineRef.current = tl

      // BEAT 1 (0.0s): Owner states concrete need
      tl.call(() => { setSettled(false); setBeat(1) }, [], 0.0)
        .to('[data-panel="need"]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(1.4)' }, 0.15)
        .to('[data-human="demand"]', { y: -4, duration: 0.25, yoyo: true, repeat: 1, ease: 'power1.out' }, 0.2)

      // BEAT 2 (1.8s): Echo finds suppliers & customers
      tl.call(() => setBeat(2), [], 1.8)
        .to('[data-slot="echo"]', { y: -10, scale: 1.08, duration: 0.36, ease: 'back.out(1.7)' }, 1.85)
        .to('[data-scan="left"]', { scaleX: 1, opacity: 1, duration: 0.42, ease: 'power2.out' }, 2.05)
        .to('[data-scan="right"]', { scaleX: 1, opacity: 1, duration: 0.42, ease: 'power2.out' }, 2.2)
        .to('[data-human="supply"]', { y: -5, duration: 0.28, yoyo: true, repeat: 1, ease: 'power1.out' }, 2.45)
        .to('[data-panel="echo"]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.38, ease: 'back.out(1.3)' }, 2.25)

      // BEAT 3 (3.5s): Moss & team separate to physically form the bridge
      tl.call(() => setBeat(3), [], 3.5)
        .to('[data-panel="need"], [data-panel="echo"]', { autoAlpha: 0, y: -4, duration: 0.25 }, 3.45)
        .to('[data-scan]', { opacity: 0, duration: 0.25 }, 3.45)
        .to(
          BRIDGE_STORY_AGENTS.map((a) => `[data-slot="${a.id}"]`),
          {
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.72,
            stagger: { each: 0.08, from: 'center' },
            ease: 'back.out(1.45)',
          },
          3.55
        )
        .to(arch, { strokeDashoffset: 0, duration: 0.95, ease: 'power2.inOut' }, 3.85)
        .to('[data-panel="moss"]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(1.3)' }, 4.1)

      // BEAT 4 (5.2s): Pico drafts
      tl.call(() => setBeat(4), [], 5.2)
        .to('[data-panel="moss"]', { autoAlpha: 0, y: -4, duration: 0.25 }, 5.15)
        .to('[data-slot="pico"]', { y: -11, scale: 1.08, duration: 0.32, ease: 'back.out(1.7)' }, 5.2)
        .to('[data-panel="pico"]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.32, ease: 'power2.out' }, 5.25)
        .to('[data-draft-line]', { autoAlpha: 1, x: 0, duration: 0.3, stagger: 0.32, ease: 'power2.out' }, 5.45)
        .to('[data-slot="pico"]', { y: 0, scale: 1, duration: 0.3, ease: 'power2.out' }, 6.75)

      // BEAT 5 (7.0s): Tally checks exact maths
      tl.call(() => setBeat(5), [], 7.0)
        .to('[data-panel="pico"]', { autoAlpha: 0, y: -4, duration: 0.25 }, 6.95)
        .to('[data-slot="tally"]', { y: -11, scale: 1.08, duration: 0.32, ease: 'back.out(1.7)' }, 7.0)
        .to('[data-panel="ledger"]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.34, ease: 'power2.out' }, 7.05)

      // BEAT 6 (8.8s): Aster blocks hidden fee (trust moment!)
      tl.call(() => setBeat(6), [], 8.8)
        .to('[data-hidden-fee]', { autoAlpha: 1, y: 0, duration: 0.32, ease: 'power2.out' }, 8.85)
        .to('[data-slot="aster"]', { y: -15, scale: 1.12, rotate: -6, duration: 0.28, ease: 'back.out(2)' }, 9.3)
        .to('[data-strike]', { scaleX: 1, duration: 0.32, ease: 'power3.inOut' }, 9.55)
        .to('[data-blocked-stamp]', { autoAlpha: 1, scale: 1, rotate: -6, duration: 0.26, ease: 'back.out(2.2)' }, 9.75)
        .to('[data-total-raw]', { autoAlpha: 0, y: -4, duration: 0.2 }, 9.95)
        .to('[data-total-clean]', { autoAlpha: 1, y: 0, duration: 0.28, ease: 'back.out(1.5)' }, 10.0)
        .to('[data-slot="aster"]', { y: 0, scale: 1, rotate: 0, duration: 0.36, ease: 'power2.out' }, 10.6)
        .to('[data-slot="tally"]', { y: 0, scale: 1, duration: 0.32, ease: 'power2.out' }, 10.65)

      // BEAT 7 (11.0s): Kito gets owner approval
      tl.call(() => setBeat(7), [], 11.0)
        .to('[data-panel="ledger"]', { autoAlpha: 0, y: -4, duration: 0.25 }, 10.95)
        .to('[data-slot="kito"]', { y: -12, scale: 1.1, duration: 0.32, ease: 'back.out(1.7)' }, 11.0)
        .to('[data-panel="approve"]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.34, ease: 'back.out(1.4)' }, 11.05)
        .to('[data-approve-btn]', { scale: 0.92, duration: 0.12, ease: 'power2.in' }, 11.95)
        .to('[data-approve-btn]', { scale: 1, duration: 0.2, ease: 'back.out(2)' }, 12.07)
        .to('[data-approved-badge]', { autoAlpha: 1, scale: 1, duration: 0.26, ease: 'back.out(1.8)' }, 12.1)
        .to('[data-slot="kito"]', { y: 0, scale: 1, duration: 0.3, ease: 'power2.out' }, 12.55)

      // BEAT 8 (12.9s): Confirmed order crosses R -> L along SVG arch path
      const orderProxy = { t: 1 }
      tl.call(() => setBeat(8), [], 12.9)
        .to('[data-panel="approve"]', { autoAlpha: 0, y: -4, duration: 0.25 }, 12.85)
        .set(orderTokenRef.current, { autoAlpha: 1 }, 12.95)
        .to(orderProxy, {
          t: 0,
          duration: 1.55,
          ease: 'power2.inOut',
          onUpdate: () => {
            const { w, h } = box()
            placeAlongPath(orderTokenRef.current, archPathRef.current, orderProxy.t, 600, 120, w, h)
          },
        }, 12.95)
        .to(orderTokenRef.current, { autoAlpha: 0, duration: 0.2 }, 14.45)

      // BEAT 9 (14.8s): Goods L -> R and Payment R -> L
      const goodsProxy = { t: 0 }
      const payProxy = { t: 1 }
      tl.call(() => setBeat(9), [], 14.8)
        .to(upper, { opacity: 1, strokeDashoffset: 0, duration: 0.45 }, 14.8)
        .to(lower, { opacity: 1, strokeDashoffset: 0, duration: 0.45 }, 14.8)
        .set([goodsTokenRef.current, payTokenRef.current], { autoAlpha: 1 }, 14.9)
        .to(goodsProxy, {
          t: 1,
          duration: 1.6,
          ease: 'power2.inOut',
          onUpdate: () => {
            const { w, h } = box()
            placeAlongPath(goodsTokenRef.current, upperPathRef.current, goodsProxy.t, 600, 120, w, h)
          },
        }, 14.9)
        .to(payProxy, {
          t: 0,
          duration: 1.6,
          ease: 'power2.inOut',
          onUpdate: () => {
            const { w, h } = box()
            placeAlongPath(payTokenRef.current, lowerPathRef.current, payProxy.t, 600, 120, w, h)
          },
        }, 14.95)
        .to('[data-human="supply"], [data-human="demand"]', { y: -7, duration: 0.26, yoyo: true, repeat: 1, ease: 'power1.out' }, 16.35)
        .to('[data-bank-badge]', { autoAlpha: 1, y: 0, duration: 0.35, ease: 'back.out(1.6)' }, 16.4)
        .to([goodsTokenRef.current, payTokenRef.current], { autoAlpha: 0, duration: 0.25 }, 16.55)
        .to('[data-panel="done"]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.3)' }, 16.45)
    }, root)

    let inView = true
    const syncPlay = () => {
      if (inView && document.visibilityState === 'visible') {
        timelineRef.current?.resume()
        idleAnimations.forEach((animation) => animation.resume())
      } else {
        timelineRef.current?.pause()
        idleAnimations.forEach((animation) => animation.pause())
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting)
        syncPlay()
      },
      { threshold: 0.1 }
    )
    io.observe(root)
    document.addEventListener('visibilitychange', syncPlay)

    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', syncPlay)
      timelineRef.current = null
      ctx.revert()
    }
  }, [reduced])

  const jumpToBeat = (id: number, pauseSec: number) => {
    setBeat(id)
    if (reduced) return
    timelineRef.current?.pause(pauseSec)
    setSettled(id === 9)
  }

  const replay = () => {
    if (reduced) return
    setSettled(false)
    setBeat(1)
    timelineRef.current?.restart()
  }

  const activeBeat = STORY_BEATS.find((b) => b.id === beat) ?? STORY_BEATS[0]

  return (
    <div
      ref={rootRef}
      className={`${styles.stage} ${reduced ? styles.reduced : ''} ${className}`}
      role="group"
      aria-label="Business Bridge story: a customer asks for 40 cotton stoles under ₹450 each; Echo finds a weaver and customer; Moss links both sides; Pico drafts the note; Tally checks ₹17,000 plus ₹800 delivery; Aster blocks an unlisted ₹1,200 fee; Kito gets owner approval; the confirmed order crosses left; goods cross right and ₹17,800 payment crosses left."
    >
      {/* Top Story Stage */}
      <div className={styles.storyBand}>
        <div className={styles.storyControls}>
          <span className={styles.beatPill}>
            <strong>{activeBeat.id}/9</strong> {activeBeat.label}
          </span>
          <button type="button" className={styles.replayBtn} onClick={replay}>
            Replay
          </button>
        </div>

        <div className={styles.panelArea}>
          <div data-panel="need" className={`${styles.storySlip} ${styles.slipNeed}`}>
            <span className={styles.slipTag}>Customer need · Example</span>
            <p>“Need 40 cotton stoles, under ₹450 each, by Friday.”</p>
          </div>

          <div data-panel="echo" className={styles.storySlip}>
            <span className={styles.slipTag}>Echo matched both sides</span>
            <p>1 local weaver (Suppliers) ↔ 1 shop owner (Customers)</p>
          </div>

          <div data-panel="moss" className={styles.storySlip}>
            <span className={styles.slipTag}>Moss connected the bridge</span>
            <p>Hand-to-hand link active between supply and demand.</p>
          </div>

          <div data-panel="pico" className={styles.storySlip}>
            <span className={styles.slipTag}>Pico draft (never auto-sent)</span>
            <div className={styles.draftLines}>
              <span data-draft-line>To: Local Weaver · 40 cotton stoles</span>
              <span data-draft-line>Target: ₹425/pc · Delivery by Friday</span>
              <span data-draft-line>Status: Waiting for owner approval</span>
            </div>
          </div>

          <div data-panel="ledger" className={`${styles.storySlip} ${styles.slipLedger}`}>
            <span className={styles.slipTag}>Tally maths · Aster check (example)</span>
            <div className={styles.mathRow}>
              <span>40 stoles × ₹425</span>
              <strong>₹17,000</strong>
            </div>
            <div className={styles.mathRow}>
              <span>Delivery</span>
              <strong>+ ₹800</strong>
            </div>
            <div data-hidden-fee className={`${styles.mathRow} ${styles.feeRow}`}>
              <span className={styles.feeText}>
                Unlisted handling fee
                <span data-strike className={styles.strikeLine} aria-hidden="true" />
              </span>
              <span className={styles.feeRight}>
                <span className={styles.feeText}>
                  + ₹1,200
                  <span data-strike className={styles.strikeLine} aria-hidden="true" />
                </span>
                <span data-blocked-stamp className={styles.blockedStamp}>✕ BLOCKED</span>
              </span>
            </div>
            <div className={styles.totalRow}>
              <span>Total</span>
              <span className={styles.totalSwap}>
                <strong data-total-raw className={styles.totalRaw}>₹19,000</strong>
                <strong data-total-clean className={styles.totalClean}>₹17,800 ✓</strong>
              </span>
            </div>
          </div>

          <div data-panel="approve" className={styles.storySlip}>
            <span className={styles.slipTag}>Kito · Human in control</span>
            <div className={styles.approveRow}>
              <span>Send order for ₹17,800?</span>
              <span data-approve-btn className={styles.approveBtn}>Approve</span>
              <span data-approved-badge className={styles.approvedBadge}>✓ Approved</span>
            </div>
          </div>

          <div data-panel="done" className={`${styles.storySlip} ${styles.slipDone}`}>
            <span className={styles.slipTag}>Completed example · Any business</span>
            <p>
              <strong>Goods →</strong> and <strong>← ₹17,800 payment</strong> crossed after{' '}
              <span className={styles.inlineBlock}>Aster blocked ₹1,200</span> and owner approved.
            </p>
          </div>
        </div>
      </div>

      {/* Main Ground Scene: Suppliers | 6 Felt Agents | Customers */}
      <div className={styles.scene}>
        {/* Left: Supply */}
        <div className={styles.bank} aria-hidden="true">
          <span data-bank-badge className={styles.bankBadge}>Order received</span>
          <svg data-human="supply" viewBox="0 0 132 126" className={styles.peopleSvg} focusable="false">
            <ellipse cx="66" cy="116" rx="50" ry="7" className={styles.shadowFill} />
            <rect x="20" y="54" width="38" height="46" rx="14" className={styles.tunicOrange} />
            <circle cx="39" cy="36" r="14" className={styles.skinA} />
            <path d="M26 35c2-10 24-11 26 0-5-3-21-3-26 0z" className={styles.hair} />
            <rect x="25" y="66" width="28" height="14" rx="3" className={styles.cloth} />
            <line x1="25" y1="73" x2="53" y2="73" className={styles.clothTrim} />
            <rect x="30" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />
            <rect x="42" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />

            <rect x="70" y="50" width="38" height="50" rx="14" className={styles.tunicSage} />
            <circle cx="89" cy="32" r="14" className={styles.skinB} />
            <path d="M76 30c3-10 23-10 26 0-5-3-21-3-26 0z" className={styles.hair} />
            <rect x="76" y="66" width="26" height="18" rx="3" className={styles.parcel} />
            <line x1="89" y1="66" x2="89" y2="84" className={styles.twine} />
            <rect x="80" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />
            <rect x="92" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />
          </svg>
          <span className={styles.bankTitle}>Suppliers</span>
        </div>

        {/* Center: Exact body0..body5 felt teammates with real vector eyes & feet on ground */}
        <div ref={bridgeRef} className={styles.bridgeWrap}>
          <svg
            viewBox="0 0 600 120"
            preserveAspectRatio="none"
            className={styles.bridgeSvg}
            aria-hidden="true"
          >
            <line data-scan="left" x1="60" y1="64" x2="4" y2="64" className={styles.scanLine} />
            <line data-scan="right" x1="60" y1="64" x2="596" y2="64" className={styles.scanLine} />
            <path ref={archPathRef} d="M 8 92 Q 300 44 592 92" className={styles.archMain} />
            <path ref={upperPathRef} d="M 10 34 Q 300 4 590 34" className={styles.laneGoods} />
            <path ref={lowerPathRef} d="M 10 108 Q 300 118 590 108" className={styles.lanePay} />
          </svg>

          <div ref={orderTokenRef} className={`${styles.token} ${styles.tokenOrder}`} aria-hidden="true">
            ← Order
          </div>
          <div ref={goodsTokenRef} className={`${styles.token} ${styles.tokenGoods}`} aria-hidden="true">
            Goods →
          </div>
          <div ref={payTokenRef} className={`${styles.token} ${styles.tokenPay}`} aria-hidden="true">
            ← ₹17,800
          </div>

          <div className={styles.agentsRow}>
            {BRIDGE_STORY_AGENTS.map((agent) => {
              const isFocus = activeBeat.activeAgent === agent.id
              const isOpen = hoveredId === agent.id
              return (
                <div key={agent.id} data-slot={agent.id} className={styles.agentSlot}>
                  <button
                    type="button"
                    className={`${styles.agentBtn} ${isFocus ? styles.agentFocused : ''}`}
                    aria-label={`${agent.name}: ${agent.role}. ${agent.oneLine}`}
                    aria-expanded={isOpen}
                    onMouseEnter={() => setHoveredId(agent.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === agent.id ? null : prev))}
                    onFocus={() => setHoveredId(agent.id)}
                    onBlur={() => setHoveredId((prev) => (prev === agent.id ? null : prev))}
                    onClick={(e) => {
                      e.stopPropagation()
                      setHoveredId((prev) => (prev === agent.id ? null : agent.id))
                    }}
                  >
                    <span
                      data-sprite={agent.id}
                      className={styles.sprite}
                      style={{ transform: `scale(${agent.scale})` }}
                    >
                      {failed[agent.id] ? (
                        <span className={styles.fallback}>{agent.name[0]}</span>
                      ) : (
                        <>
                          <img
                            src={`${assetBasePath}${agent.src}`}
                            alt={agent.alt}
                            width={128}
                            height={128}
                            loading="eager"
                            decoding="async"
                            fetchPriority={agent.priority ? 'high' : 'auto'}
                            className={styles.agentImg}
                            onError={() => setFailed((p) => ({ ...p, [agent.id]: true }))}
                          />
                          {/* Real solid-vector eyes + mouth on clean faceless body0..body5 (matching Mascot.tsx) */}
                          <span
                            className={`${styles.gaze} ${agent.darkBodyRim ? styles.gazeRim : ''}`}
                            style={{ top: agent.eyeY }}
                            aria-hidden="true"
                          >
                            <i data-eye={agent.id} className={styles.eye} />
                            <i data-eye={agent.id} className={styles.eye} />
                          </span>
                          <span
                            className={styles.mouth}
                            style={{ top: agent.mouthY }}
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </span>
                    <span className={styles.agentShadow} aria-hidden="true" />
                    <span className={styles.agentName}>{agent.name}</span>
                  </button>

                  <div
                    role="tooltip"
                    className={`${styles.tooltip} ${isOpen ? styles.tooltipOpen : ''}`}
                  >
                    <strong>{agent.name}</strong>
                    <span>{agent.role}</span>
                    <small>{agent.oneLine}</small>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right: Demand */}
        <div className={styles.bank} aria-hidden="true">
          <span data-bank-badge className={styles.bankBadge}>Stoles received</span>
          <svg data-human="demand" viewBox="0 0 132 126" className={styles.peopleSvg} focusable="false">
            <ellipse cx="66" cy="116" rx="50" ry="7" className={styles.shadowFill} />
            <rect x="24" y="52" width="38" height="48" rx="14" className={styles.tunicOchre} />
            <circle cx="43" cy="34" r="14" className={styles.skinB} />
            <path d="M30 32c2-10 24-10 26 0-5-3-21-3-26 0z" className={styles.hair} />
            <rect x="31" y="66" width="22" height="19" rx="3" className={styles.tote} />
            <path d="M35 66v-4a7 7 0 0 1 14 0v4" fill="none" strokeWidth="2.4" className={styles.toteHandle} />
            <rect x="34" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />
            <rect x="46" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />

            <rect x="74" y="54" width="38" height="46" rx="14" className={styles.tunicClay} />
            <circle cx="93" cy="36" r="14" className={styles.skinA} />
            <path d="M80 34c3-10 23-10 26 0-6-3-20-3-26 0z" className={styles.hair} />
            <path d="M110 66c6-7 8-13 6-17" fill="none" strokeWidth="5.5" strokeLinecap="round" className={styles.skinAStroke} />
            <rect x="83" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />
            <rect x="95" y="98" width="7" height="16" rx="3" className={styles.inkLeg} />
          </svg>
          <span className={styles.bankTitle}>Customers</span>
        </div>
      </div>

      {/* Bottom caption + 9-step dots */}
      <div className={styles.footerBar}>
        <p className={styles.caption}>{activeBeat.caption}</p>
        <div className={styles.dots} role="group" aria-label="Story steps">
          {STORY_BEATS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`${styles.dot} ${beat === b.id ? styles.dotActive : ''}`}
              aria-label={`Jump to step ${b.id}: ${b.label}`}
              aria-current={beat === b.id ? 'step' : undefined}
              onClick={() => jumpToBeat(b.id, b.pauseSec)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
