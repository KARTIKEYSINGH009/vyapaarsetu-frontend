'use client'
import { useEffect, useRef } from 'react'
// Exact cute agents from Dhyey Patel's VyapaarSetu repo: body0-5.webp are
// Echo, Pico, Kito, Moss, Aster, Tally. Their gear is already baked into
// the assets (headphones, rust bandana, dark beanie, leaf ears, cream
// scarf, teal overalls), so no gear overlay is drawn. Only the small
// eyes and mouth from vyapaarsetu-five sit on top.
export default function Mascot({ index }: { index: number }) {
  const el = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const node = el.current!
    function look(e: PointerEvent) {
      const r = node.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) return
      const dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height * 0.45,
        d = Math.max(55, Math.hypot(dx, dy))
      node.style.setProperty('--x', `${(38 * dx) / d}%`)
      node.style.setProperty('--y', `${(38 * dy) / d}%`)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    window.addEventListener('pointermove', look)
    return () => window.removeEventListener('pointermove', look)
  }, [])
  return (
    <span
      ref={el}
      aria-hidden
      className={`buddy b${index}`}
      style={{ backgroundImage: `url(/body${index}.webp?v=exact-cute)`, animationDelay: `-${index * 0.63}s` }}
    >
      <span className="gaze"><i /><i /></span>
      <span className="mouth" />
    </span>
  )
}
