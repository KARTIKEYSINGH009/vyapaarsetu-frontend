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

/* ------------------------------------------------------------------ */
/* Bridge geometry. One arched deck, drawn as a real structure:        */
/* back edge, planked top surface, front fascia, rails, posts,        */
/* cables, piers and grassy banks. All curves share the same arch     */
/* so every plank, post and token lane sits on the same bridge.       */
/* ------------------------------------------------------------------ */
type Pt = { x: number; y: number }
const quad = (p0: Pt, c: Pt, p2: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * c.x + t * t * p2.x,
  y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * c.y + t * t * p2.y,
})
const DECK_BACK = { p0: { x: 24, y: 232 }, c: { x: 300, y: 164 }, p2: { x: 576, y: 232 } }
const DECK_FRONT = { p0: { x: 24, y: 250 }, c: { x: 300, y: 186 }, p2: { x: 576, y: 250 } }
const backAt = (t: number) => quad(DECK_BACK.p0, DECK_BACK.c, DECK_BACK.p2, t)
const frontAt = (t: number) => quad(DECK_FRONT.p0, DECK_FRONT.c, DECK_FRONT.p2, t)
const curvePath = (dy: number, from = DECK_BACK) =>
  `M ${from.p0.x} ${from.p0.y + dy} Q ${from.c.x} ${from.c.y + dy} ${from.p2.x} ${from.p2.y + dy}`
const PLANK_TS = Array.from({ length: 19 }, (_, i) => i / 18)
const POST_TS = [0.015, 0.14, 0.27, 0.4, 0.5, 0.6, 0.73, 0.86, 0.985]
const BALUSTER_TS = Array.from({ length: 25 }, (_, i) => 0.02 + (i / 24) * 0.96)
const plankPolygon = (t0: number, t1: number) => {
  const a = backAt(t0)
  const b = backAt(t1)
  const c = frontAt(t1)
  const d = frontAt(t0)
  return `${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y} ${d.x},${d.y}`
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

      // 2. Prepare route + scan stroke lengths (no DrawSVG plugin required)
      const arch = archPathRef.current
      const upper = upperPathRef.current
      const lower = lowerPathRef.current
      ;[arch, upper, lower].forEach((path) => {
        if (!path) return
        gsap.set(path, { strokeDasharray: '8 6', strokeDashoffset: 56, opacity: 0 })
      })
      gsap.utils.toArray<SVGPathElement>('[data-scan]').forEach((path) => {
        gsap.set(path, { strokeDasharray: '1 7', strokeDashoffset: 160, opacity: 0 })
      })
      // Bridge structure starts as banks + foundations; deck, rails and
      // cables are built by Moss in beat 3.
      gsap.set('[data-bridge-build]', { autoAlpha: 0, y: 10 })
      gsap.set('[data-bridge-plank]', { autoAlpha: 0, y: 6 })
      gsap.set('[data-bridge-post]', { autoAlpha: 0, scaleY: 0.2, transformOrigin: '50% 100%' })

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
        .to('[data-scan="left"]', { strokeDashoffset: 0, opacity: 1, duration: 0.9, ease: 'power2.out' }, 2.05)
        .to('[data-scan="right"]', { strokeDashoffset: 0, opacity: 1, duration: 1.1, ease: 'power2.out' }, 2.2)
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
        .to('[data-bridge-build="piers"]', { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 3.7)
        .to('[data-bridge-build="deck"]', { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 3.85)
        .to('[data-bridge-plank]', { autoAlpha: 1, y: 0, duration: 0.3, stagger: { each: 0.028, from: 'center' }, ease: 'power2.out' }, 3.95)
        .to('[data-bridge-post]', { autoAlpha: 1, scaleY: 1, duration: 0.34, stagger: { each: 0.035, from: 'center' }, ease: 'back.out(1.6)' }, 4.15)
        .to('[data-bridge-build="rails"]', { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 4.3)
        .to('[data-bridge-build="cables"]', { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 4.45)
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
        .to(arch, { opacity: 1, strokeDashoffset: 0, duration: 0.4 }, 12.9)
        .set(orderTokenRef.current, { autoAlpha: 1 }, 12.95)
        .to(orderProxy, {
          t: 0,
          duration: 1.55,
          ease: 'power2.inOut',
          onUpdate: () => {
            const { w, h } = box()
            placeAlongPath(orderTokenRef.current, archPathRef.current, orderProxy.t, 600, 300, w, h)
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
            placeAlongPath(goodsTokenRef.current, upperPathRef.current, goodsProxy.t, 600, 300, w, h)
          },
        }, 14.9)
        .to(payProxy, {
          t: 0,
          duration: 1.6,
          ease: 'power2.inOut',
          onUpdate: () => {
            const { w, h } = box()
            placeAlongPath(payTokenRef.current, lowerPathRef.current, payProxy.t, 600, 300, w, h)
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
            viewBox="0 0 600 300"
            preserveAspectRatio="none"
            className={styles.bridgeSvg}
            aria-hidden="true"
          >
            <defs>
              <marker id="bs-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" className={styles.arrowHead} />
              </marker>
            </defs>

            {/* Grassy banks the bridge lands on */}
            <g className={styles.banks}>
              <path d="M -10 300 L -10 258 Q 6 230 52 224 Q 108 218 134 246 Q 146 262 144 300 Z" className={styles.bankEarth} />
              <path d="M -10 252 Q 30 222 80 228 Q 122 233 142 254 L 142 268 Q 96 244 44 246 Q 8 248 -10 262 Z" className={styles.bankGrass} />
              <path d="M 610 300 L 610 258 Q 594 230 548 224 Q 492 218 466 246 Q 454 262 456 300 Z" className={styles.bankEarth} />
              <path d="M 610 252 Q 570 222 520 228 Q 478 233 458 254 L 458 268 Q 504 244 556 246 Q 592 248 610 262 Z" className={styles.bankGrass} />
              {/* stream in the gap below */}
              <path d="M 150 292 Q 225 282 300 292 Q 375 302 450 292 L 450 300 L 150 300 Z" className={styles.stream} />
              <path d="M 190 293 q 14 -5 28 0 M 286 296 q 14 -5 28 0 M 382 293 q 14 -5 28 0" className={styles.streamLine} />
              {/* bushes, stones, grass tufts */}
              {[
                [18, 244, 13], [44, 238, 10], [104, 240, 11], [128, 250, 9],
                [582, 244, 13], [556, 238, 10], [496, 240, 11], [472, 250, 9],
              ].map(([cx, cy, r], i) => (
                <g key={i} className={styles.bush}>
                  <circle cx={cx} cy={cy} r={r} />
                  <circle cx={cx - r * 0.7} cy={cy + 3} r={r * 0.65} />
                  <circle cx={cx + r * 0.7} cy={cy + 3} r={r * 0.65} />
                </g>
              ))}
              <path d="M 62 252 l 3 -9 M 68 252 l 0 -10 M 74 252 l -3 -9 M 526 252 l 3 -9 M 532 252 l 0 -10 M 538 252 l -3 -9" className={styles.grassTuft} />
              {/* tiny supply stall, left bank */}
              <g className={styles.stall}>
                <rect x="6" y="206" width="34" height="30" rx="4" />
                <path d="M 2 208 Q 23 194 44 208 L 40 216 Q 23 208 6 216 Z" className={styles.stallRoof} />
                <rect x="12" y="220" width="10" height="9" className={styles.stallBox} />
                <rect x="25" y="222" width="9" height="7" className={styles.stallBox} />
              </g>
              {/* tree, right bank */}
              <g className={styles.tree}>
                <path d="M 574 238 L 578 206 L 582 238 Z" className={styles.treeTrunk} />
                <circle cx="578" cy="192" r="24" />
                <circle cx="558" cy="204" r="16" />
                <circle cx="598" cy="204" r="16" />
              </g>
            </g>

            {/* Piers + arch rib under the deck */}
            <g data-bridge-build="piers">
              {[150, 450].map((x) => (
                <g key={x} className={styles.pier}>
                  <path d={`M ${x - 16} 236 L ${x - 24} 292 L ${x - 10} 292 L ${x - 4} 240 Z`} />
                  <path d={`M ${x + 16} 236 L ${x + 24} 292 L ${x + 10} 292 L ${x + 4} 240 Z`} />
                  <path d={`M ${x - 18} 254 L ${x + 18} 282 M ${x + 18} 254 L ${x - 18} 282`} className={styles.pierBrace} />
                  <rect x={x - 30} y="288" width="60" height="10" rx="5" className={styles.footing} />
                </g>
              ))}
              <path d="M 30 262 Q 300 196 570 262" className={styles.archRib} />
              <path d="M 30 274 Q 300 210 570 274" className={styles.archRibThin} />
            </g>

            {/* Deck: fascia, planked top surface, stitched edges */}
            <g data-bridge-build="deck">
              <path d="M 24 250 Q 300 186 576 250 L 576 272 Q 300 210 24 272 Z" className={styles.deckFascia} />
              <path d="M 24 258 Q 300 196 576 258" className={styles.fasciaStitch} />
              <path
                d={`M ${DECK_BACK.p0.x} ${DECK_BACK.p0.y} Q ${DECK_BACK.c.x} ${DECK_BACK.c.y} ${DECK_BACK.p2.x} ${DECK_BACK.p2.y} L ${DECK_FRONT.p2.x} ${DECK_FRONT.p2.y} Q ${DECK_FRONT.c.x} ${DECK_FRONT.c.y} ${DECK_FRONT.p0.x} ${DECK_FRONT.p0.y} Z`}
                className={styles.deckTop}
              />
            </g>
            <g>
              {PLANK_TS.slice(0, -1).map((t, i) => (
                <polygon
                  key={i}
                  data-bridge-plank
                  points={plankPolygon(t, PLANK_TS[i + 1])}
                  className={i % 2 ? styles.plankA : styles.plankB}
                />
              ))}
              <path data-bridge-build="deck" d={curvePath(6)} className={styles.deckSeam} />
              <path data-bridge-build="deck" d={curvePath(12)} className={styles.deckSeam} />
              <path data-bridge-build="deck" d={curvePath(0)} className={styles.deckEdgeBack} />
              <path d={`M ${DECK_FRONT.p0.x} ${DECK_FRONT.p0.y} Q ${DECK_FRONT.c.x} ${DECK_FRONT.c.y} ${DECK_FRONT.p2.x} ${DECK_FRONT.p2.y}`} data-bridge-build="deck" className={styles.deckEdgeFront} />
            </g>

            {/* Back rail: posts, balusters, two rails, diagonal cables */}
            <g data-bridge-build="rails">
              {BALUSTER_TS.map((t, i) => {
                const b = backAt(t)
                return <line key={i} x1={b.x} y1={b.y} x2={b.x} y2={b.y - 19} className={styles.baluster} />
              })}
              <path d={curvePath(-11)} className={styles.railMid} />
              <path d={curvePath(-22)} className={styles.railTop} />
            </g>
            <g>
              {POST_TS.map((t, i) => {
                const b = backAt(t)
                return (
                  <g key={i} data-bridge-post>
                    <rect x={b.x - 3} y={b.y - 29} width="6" height="31" rx="3" className={styles.post} />
                    <circle cx={b.x} cy={b.y - 31} r="4" className={styles.postCap} />
                  </g>
                )
              })}
            </g>
            <g data-bridge-build="cables">
              {/* end pylons + suspension cables to the deck */}
              {[82, 518].map((x) => (
                <g key={x}>
                  <rect x={x - 5} y="168" width="10" height="84" rx="4" className={styles.pylon} />
                  <circle cx={x} cy="164" r="7" className={styles.postCap} />
                </g>
              ))}
              <path d="M 82 168 Q 190 194 300 208" className={styles.cable} />
              <path d="M 518 168 Q 410 194 300 208" className={styles.cable} />
              <path d="M 82 168 L 150 224 M 518 168 L 450 224" className={styles.cable} />
              {/* diagonal braces between back posts */}
              {POST_TS.slice(0, -1).map((t, i) => {
                const a = backAt(t)
                const b = backAt(POST_TS[i + 1])
                return (
                  <line key={i} x1={a.x} y1={a.y - 21} x2={b.x} y2={b.y - 2} className={styles.brace} />
                )
              })}
            </g>

            {/* Echo's curved search lines to both banks */}
            <path data-scan="left" d="M 128 178 Q 82 150 44 196" className={styles.scanLine} markerEnd="url(#bs-arrow)" />
            <path data-scan="right" d="M 142 172 Q 350 108 556 196" className={styles.scanLine} markerEnd="url(#bs-arrow)" />

            {/* Route lanes along the deck */}
            <path ref={upperPathRef} d="M 30 236 Q 300 168 570 236" className={styles.laneGoods} />
            <path ref={archPathRef} d="M 24 247 Q 300 181 576 247" className={styles.laneOrder} />
            <path ref={lowerPathRef} d="M 24 270 Q 300 208 576 270" className={styles.lanePay} />
          </svg>

          {/* Front rail, in front of the agents' feet for depth */}
          <svg
            viewBox="0 0 600 300"
            preserveAspectRatio="none"
            className={styles.bridgeFrontSvg}
            aria-hidden="true"
          >
            <g data-bridge-build="rails">
              {BALUSTER_TS.map((t, i) => {
                const f = frontAt(t)
                return <line key={i} x1={f.x} y1={f.y + 26} x2={f.x} y2={f.y + 14} className={styles.balusterFront} />
              })}
              <path d={`M ${DECK_FRONT.p0.x} ${DECK_FRONT.p0.y + 20} Q ${DECK_FRONT.c.x} ${DECK_FRONT.c.y + 20} ${DECK_FRONT.p2.x} ${DECK_FRONT.p2.y + 20}`} className={styles.railMidFront} />
              <path d={`M ${DECK_FRONT.p0.x} ${DECK_FRONT.p0.y + 11} Q ${DECK_FRONT.c.x} ${DECK_FRONT.c.y + 11} ${DECK_FRONT.p2.x} ${DECK_FRONT.p2.y + 11}`} className={styles.railTopFront} />
            </g>
            <g>
              {POST_TS.map((t, i) => {
                const f = frontAt(t)
                return (
                  <g key={i} data-bridge-post>
                    <rect x={f.x - 3} y={f.y + 6} width="6" height="24" rx="3" className={styles.postFront} />
                    <circle cx={f.x} cy={f.y + 5} r="4" className={styles.postCap} />
                  </g>
                )
              })}
            </g>
          </svg>

          <div ref={orderTokenRef} className={`${styles.token} ${styles.tokenOrder}`} aria-hidden="true">
            <span className={styles.tokenDoc} /> ← Order
          </div>
          <div ref={goodsTokenRef} className={`${styles.token} ${styles.tokenGoods}`} aria-hidden="true">
            <span className={styles.tokenBox} /> Goods →
          </div>
          <div ref={payTokenRef} className={`${styles.token} ${styles.tokenPay}`} aria-hidden="true">
            ← <span className={styles.tokenCoin}>₹</span> 17,800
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
          <span data-bank-badge className={styles.bankBadge}>Goods received</span>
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
