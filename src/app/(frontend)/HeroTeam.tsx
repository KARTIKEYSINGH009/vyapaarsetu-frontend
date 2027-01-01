'use client'

import { useState } from 'react'

// Landing hero: six individual clean agents positioned overlapping in the
// exact sticked composition (Echo/Kito/Tally back, Pico/Moss/Aster front),
// like Kartikey's Figma hero. Combined as one group, but each agent is
// separate: idle bob/tilt, eyelid blink, group-hover staggered wave, and a
// stronger individual lift with a short name/job chip on hover or tap.
type HeroAgent = {
  index: number
  name: string
  job: string
  left: string
  top: string
  width: string
  z: number
  bob: string
  blink: string
  waveDelay: string
  lid: string
  eyes: [number, number][]
}

// Eye centres as % of each square agents-v2 asset; Aster already winks with
// one eye, so only the open eye blinks.
const team: HeroAgent[] = [
  { index: 0, name: 'Echo', job: 'Finds people', left: '-6%', top: '3%', width: '54%', z: 1, bob: '4.6s', blink: '4.9s', waveDelay: '0s', lid: '#5f8fc0', eyes: [[40.5, 42.7], [64, 41.7]] },
  { index: 2, name: 'Kito', job: 'Runs the team', left: '24%', top: '-5%', width: '54%', z: 2, bob: '4.1s', blink: '5.7s', waveDelay: '0.09s', lid: '#e8d5b5', eyes: [[40.5, 48.7], [59, 49.7]] },
  { index: 5, name: 'Tally', job: 'Checks maths', left: '53%', top: '5%', width: '54%', z: 1, bob: '4.9s', blink: '6.3s', waveDelay: '0.18s', lid: '#8a5527', eyes: [[41.5, 40.7], [62.5, 41.7]] },
  { index: 1, name: 'Pico', job: 'Drafts messages', left: '-4%', top: '40%', width: '46%', z: 3, bob: '3.7s', blink: '4.3s', waveDelay: '0.27s', lid: '#e87f68', eyes: [[57, 58.2], [71, 58.2]] },
  { index: 3, name: 'Moss', job: 'Connects both sides', left: '27%', top: '39%', width: '46%', z: 4, bob: '4.3s', blink: '5.2s', waveDelay: '0.36s', lid: '#93c25c', eyes: [[40.5, 55.2], [61, 54.7]] },
  { index: 4, name: 'Aster', job: 'Blocks hidden costs', left: '55%', top: '38%', width: '48%', z: 3, bob: '3.9s', blink: '4.6s', waveDelay: '0.45s', lid: '#e8ac2e', eyes: [[43.5, 44.7]] },
]

export default function HeroTeam({ onSelect }: { onSelect?: (i: number) => void }) {
  const [groupActive, setGroupActive] = useState(false)
  const [tapped, setTapped] = useState<string | null>(null)

  return (
    <div
      className="heroArt heroArtTeam"
      data-active={groupActive}
      role="group"
      aria-label="Meet your six agents: Echo, Kito, Tally, Pico, Moss and Aster, sticked together as one team"
      onPointerEnter={(e) => e.pointerType !== 'touch' && setGroupActive(true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') {
          setGroupActive(false)
          setTapped(null)
        }
      }}
    >
      {team.map((a) => (
        <a
          key={a.name}
          href="#agents"
          className={`heroAgent${tapped === a.name ? ' heroAgentTapped' : ''}`}
          style={{ left: a.left, top: a.top, width: a.width, zIndex: a.z }}
          aria-label={`${a.name} · ${a.job}`}
          onFocus={(e) => e.currentTarget.matches(':focus-visible') && setGroupActive(true)}
          onBlur={() => setGroupActive(false)}
          onClick={(event) => {
            // First tap on touch screens plays the group wave and shows this
            // agent's name; a second tap follows through to the agents.
            if (window.matchMedia('(hover: none)').matches && tapped !== a.name) {
              event.preventDefault()
              setTapped(a.name)
              setGroupActive(true)
              return
            }
            onSelect?.(a.index)
          }}
        >
          <span className="heroAgentBob" style={{ animationDuration: a.bob, animationDelay: `-${a.index * 0.57}s` }}>
            <span className="heroAgentWave" style={{ animationDelay: a.waveDelay }}>
              <img
                src={`/agents-v2/${a.name}.webp`}
                alt=""
                draggable={false}
                fetchPriority={a.name === 'Kito' ? 'high' : 'auto'}
                width={512}
                height={512}
              />
              {a.eyes.map(([x, y], i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className="heroEyelid"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    background: a.lid,
                    animationDuration: a.blink,
                    animationDelay: `${a.index * 0.83}s`,
                  }}
                />
              ))}
            </span>
          </span>
          <span className={`heroTeamChip${a.z >= 3 ? ' heroTeamChipFront' : ''}`} aria-hidden="true">
            {a.name} · {a.job}
          </span>
        </a>
      ))}
    </div>
  )
}
