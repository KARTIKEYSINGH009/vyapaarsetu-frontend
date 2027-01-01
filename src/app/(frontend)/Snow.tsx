'use client'
import { useEffect, useState, useRef } from 'react'
import Weather from './Weather'
export default function Snow() {
  const [on, set] = useState(false)
  const ball = useRef<HTMLElement>(null)
  useEffect(() => {
    const check = () => set(document.documentElement.dataset.mode === 'winter')
    check()
    const o = new MutationObserver(check)
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] })
    return () => o.disconnect()
  }, [])
  if (!on) return null
  return (
    <span
      role="button"
      tabIndex={0}
      aria-label="Roll snow with arrows. Press space to toss it."
      title="Drag to roll a snowman · flick to throw"
      className="winter"
    >
      <Weather ball={ball} />
      <i ref={ball} hidden>
        {' '}
        <svg
          aria-hidden="true"
          viewBox="0 0 62 90"
          className="absolute bottom-0 left-1/2 w-[62px] -translate-x-1/2"
        >
          <path d="M4 39L29 56L58 37M9 43V36M51 42V34" stroke="#74503c" strokeWidth="2.5" />
          <circle cx="31" cy="47" r="15" fill="white" stroke="#bfd6e7" />
          <circle cx="31" cy="23" r="12" fill="white" stroke="#bfd6e7" />
          <path fill="#1a3545" d="M16 16v-3h6V2h18v11h6v3z" />
          <path stroke="#d74c24" strokeWidth="5" strokeLinecap="round" d="M21 33h20l4 15" />
          <path d="M31 23l11 2-11 2" fill="#ed8126" />
          <g fill="#183045">
            {[
              [26, 21],
              [36, 21],
              [31, 43],
              [31, 52],
              [31, 65],
              [31, 75],
            ].map(([cx, cy]) => (
              <circle key={cx + '-' + cy} cx={cx} cy={cy} r="1.8" />
            ))}
          </g>
        </svg>
      </i>
    </span>
  )
}
