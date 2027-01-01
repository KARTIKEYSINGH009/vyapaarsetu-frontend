'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { agents } from './agents'
const byName: Record<string, number> = { Echo: 0, Pico: 1, Kito: 2, Moss: 3, Aster: 4, Tally: 5 }
const shortHint: Record<string, string> = { Kito: 'Runs team', Echo: 'Finds customers, suppliers', Pico: 'Drafts messages', Moss: 'Connects both sides', Aster: 'Blocks hidden costs', Tally: 'Checks maths' }
type Layer = { name: string; left: number; top: number; width: number; z: number; pace: number; column: number; row: number }
// Clean isolated agents-v2 assets only. No crew cutouts, eyelid sprites or detail overlays.
const layers: Layer[] = [
  { name: 'Echo', left: 0, top: 7, width: 37, z: 1, pace: 6.4, column: 18, row: 0 },
  { name: 'Tally', left: 63, top: 7, width: 37, z: 1, pace: 7.3, column: 82, row: 0 },
  { name: 'Kito', left: 31.5, top: 0, width: 37, z: 2, pace: 5.9, column: 50, row: 0 },
  { name: 'Pico', left: 5, top: 43, width: 35, z: 3, pace: 6.8, column: 22, row: 1 },
  { name: 'Aster', left: 60, top: 43, width: 35, z: 3, pace: 5.5, column: 78, row: 1 },
  { name: 'Moss', left: 32.5, top: 43, width: 35, z: 4, pace: 7.7, column: 50, row: 1 },
]
export default function HeroTeam({ onSelect }: { onSelect?: (i: number) => void }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const touch = useRef(false)
  const [active, setActive] = useState<Layer>()
  const [pinned, pin] = useState(false)
  function close() { setActive(undefined); pin(false) }
  useEffect(() => {
    if (!pinned) return
    function outside(e: PointerEvent) { if (!stageRef.current?.contains(e.target as Node)) close() }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [pinned])
  return (
    <div className="heroArt" ref={stageRef} role="group" aria-label="Meet your six agents"
      onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !pinned) close() }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close() }}
      onKeyDown={(e) => { if (e.key === 'Escape') close() }}>
      {layers.map((layer, i) => {
        const current = active?.name === layer.name
        const style = { left: `${layer.left}%`, top: `${layer.top}%`, width: `${layer.width}%`, aspectRatio: '1', zIndex: layer.z, '--order': i, '--pace': `${layer.pace}s`, '--phase': `${-i * 1.41}s` } as CSSProperties
        return (
          <div className={`crewMember ${layer.name}`} key={layer.name} style={style} data-active={current}>
            <div className="crewLift" aria-hidden="true"><div className="crewIdle">
              <img src={`/agents-v2/${layer.name}.webp`} alt="" draggable={false} fetchPriority="high" width={512} height={512} />
            </div></div>
            <a className="crewHit" href="#agents" aria-label={`Meet ${layer.name}, ${agents[byName[layer.name]][1]}`}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setActive(layer); pin(false) } }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !pinned) close() }}
              onPointerDown={(e) => { touch.current = e.pointerType !== 'mouse' }}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setActive(layer) }}
              onClick={(e) => { onSelect?.(byName[layer.name]); if (e.detail !== 0 && touch.current && !(current && pinned)) { e.preventDefault(); setActive(layer); pin(true) } else close() }} />
          </div>
        )
      })}
      {active && <div key={active.name} className="crewHint" data-pinned={pinned} style={{ '--anchor': `${active.column}%`, bottom: active.row ? '52%' : '88%' } as CSSProperties}><strong>{active.name}</strong> · {shortHint[active.name]}</div>}
    </div>
  )
}
