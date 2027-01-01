'use client'

// Landing hero: one intact team composition, never a separated individual grid.
// The six agents stay together as a single group image with a gentle
// whole-group float. Individual agents live in the Agents section below.
export default function HeroTeam({ onSelect }: { onSelect?: (i: number) => void }) {
  return (
    <div className="heroArt heroArtIntact">
      <a
        className="heroTeamIntact"
        href="#agents"
        aria-label="Meet your six agents: Echo, Pico, Kito, Moss, Aster and Tally"
        onClick={() => onSelect?.(2)}
      >
        <img
          src="/team-intact.webp"
          alt="Echo, Kito, Tally, Pico, Moss and Aster together as one team"
          draggable={false}
          fetchPriority="high"
          width={920}
          height={652}
        />
      </a>
    </div>
  )
}
