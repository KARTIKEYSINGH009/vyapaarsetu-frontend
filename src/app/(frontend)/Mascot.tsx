'use client'
import { useEffect, useRef, useId } from 'react'
// Exact cute agents from Dhyey Patel's VyapaarSetu repo: body0-5.webp are
// Echo, Pico, Kito, Moss, Aster, Tally; this overlay adds their eyes,
// mouth and knitted gear exactly as on vyapaarsetu-five.
export default function Mascot({ index }: { index: number }) {
  const knit = useId()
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
      <svg
        className="gear"
        viewBox="0 0 200 200"
        fill={['#de5336', '#197467', '#134664', '#c13938', '#994355', '#23678e'][index]}
      >
        <defs>
          <pattern id={knit} width="7" height="9" patternUnits="userSpaceOnUse">
            <path d="M1 1L4 7L6 1" stroke="white" strokeOpacity=".22" fill="none" strokeWidth="2" />
          </pattern>
        </defs>
        {index === 1 || index === 5 || index === 4 ? (
          <g transform={`translate(100 ${index === 4 ? 48 : index === 5 ? 54 : 45}) rotate(${index === 4 ? -14 : 8}) scale(${index === 4 ? 0.69 : 0.87})`}>
            <path d="M-53 0Q-49 -52 0 -52Q49 -52 53 0Z" />
            <circle cy="-52" r="12" fill="#fff4d9" />
            <rect x="-59" y="-11" width="118" height="24" rx="11" />
            <rect x="-59" y="-11" width="118" height="24" rx="11" fill={`url(#${knit})`} />
          </g>
        ) : (
          <g transform={`translate(100 ${index === 2 ? 134 : 126})`}>
            <rect x="22" width="24" height="49" rx="8" transform="rotate(-11)" />
            <path d="M-57 -7Q0 10 57 -7" stroke="currentColor" strokeWidth="24" strokeLinecap="round" />
            <path d="M-57 -7Q0 10 57 -7" stroke={`url(#${knit})`} strokeWidth="24" />
          </g>
        )}
      </svg>
      <span className="gaze"><i /><i /></span>
      <span className="mouth" />
    </span>
  )
}
