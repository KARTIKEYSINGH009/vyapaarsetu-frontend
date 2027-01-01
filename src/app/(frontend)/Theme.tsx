'use client'
import { useState, useRef, useEffect } from 'react'
import { Palette, Check } from 'lucide-react'
const palettes = [
  ['day', 'Light', '#dededb'],
  ['night', 'Dark', '#202425'],
  ['winter', 'Winter', '#88bbdb'],
]
export default function Theme({ dashboard = false }: { dashboard?: boolean } = {}) {
  const [open, set] = useState(false),
    [mode, pick] = useState('day')
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!host.current?.contains(e.target as Node)) set(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  return (
    <div
      ref={host}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false)
      }}
    >
      <button
        title="Choose theme"
        aria-label="Choose theme"
        aria-expanded={open}
        className="theme"
        onClick={() => {
          pick(document.documentElement.dataset.mode || 'day')
          set(!open)
        }}
      >
        <Palette size={20} />
      </button>
      {open && (
        <div className="swatches">
          {palettes.slice(0, dashboard ? 3 : 2).map(([id, label, color]) => (
            <button
              key={id}
              onClick={() => {
                document.documentElement.dataset.mode = id
                pick(id)
                set(false)
                try {
                  localStorage.setItem('vs-mode', id)
                } catch {}
              }}
            >
              <span style={{ background: color }} className="size-5 rounded-full" />
              {label}
              {mode === id && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
