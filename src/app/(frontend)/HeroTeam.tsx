'use client'

import { useState } from 'react'

const chips = [
  ['Echo', 'chip-echo'],
  ['Kito', 'chip-kito'],
  ['Tally', 'chip-tally'],
  ['Pico', 'chip-pico'],
  ['Moss', 'chip-moss'],
  ['Aster', 'chip-aster'],
] as const

// Landing hero: Kartikey's original agents sticked together as one exact
// group composition. Never separated individuals here. The whole group
// lifts and tilts on hover, focus or tap; short name chips appear.
export default function HeroTeam({ onSelect }: { onSelect?: (i: number) => void }) {
  const [active, setActive] = useState(false)

  return (
    <div className="heroArt heroArtIntact" data-active={active}>
      <a
        className="heroTeamIntact"
        href="#agents"
        aria-label="Meet your six agents: Echo, Pico, Kito, Moss, Aster and Tally"
        onPointerEnter={(e) => e.pointerType !== 'touch' && setActive(true)}
        onPointerLeave={(e) => e.pointerType !== 'touch' && setActive(false)}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActive(true)}
        onBlur={() => setActive(false)}
        onClick={(event) => {
          // First tap on touch screens plays the group animation and shows
          // the name chips; a second tap follows through to the agents.
          if (window.matchMedia('(hover: none)').matches && !active) {
            event.preventDefault()
            setActive(true)
            return
          }
          onSelect?.(2)
        }}
      >
        <img
          src="/team-original-sticked-v3.webp"
          alt="Echo, Kito, Tally, Pico, Moss and Aster sticked together as one team"
          draggable={false}
          fetchPriority="high"
          width={866}
          height={656}
        />
        <span className="heroTeamChips" aria-hidden="true">
          {chips.map(([name, className]) => (
            <span key={name} className={`heroTeamChip ${className}`}>
              {name}
            </span>
          ))}
        </span>
      </a>
    </div>
  )
}
