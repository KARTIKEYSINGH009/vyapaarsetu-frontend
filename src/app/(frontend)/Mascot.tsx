'use client'
// Figma Make agents: individual plush assets, traits only fixed.
// Echo headphones, Pico bandana, Kito beanie, Moss leaf sprouts,
// Aster star with scarf, Tally overalls. Full-body contain crop.
const files = ['Echo', 'Pico', 'Kito', 'Moss', 'Aster', 'Tally'] as const
export default function Mascot({ index }: { index: number }) {
  return (
    <span aria-hidden className={`buddy buddy-figma b${index}`} style={{ animationDelay: `-${index * 0.63}s` }}>
      <img src={`/agents-v2/${files[index]}.webp`} alt="" loading="lazy" decoding="async" draggable={false} />
    </span>
  )
}
