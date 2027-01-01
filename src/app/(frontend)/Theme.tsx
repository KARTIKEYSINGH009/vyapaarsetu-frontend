'use client'
import { useEffect, useRef, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'

export type ThemeChoice = 'system' | 'light' | 'dark'
const options: { id: ThemeChoice; label: string; Icon: typeof Monitor }[] = [
  { id: 'system', label: 'System', Icon: Monitor },
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
]
export function applyTheme(choice: ThemeChoice) {
  const dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = choice
  document.documentElement.dataset.mode = dark ? 'night' : 'day'
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}
export default function Theme() {
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState<ThemeChoice>('system')
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let saved: ThemeChoice = 'system'
    try {
      const v = localStorage.getItem('vs-theme')
      if (v === 'system' || v === 'light' || v === 'dark') saved = v
      else if (localStorage.getItem('vs-mode') === 'night') saved = 'dark'
      else if (localStorage.getItem('vs-mode') === 'day') saved = 'light'
    } catch {}
    setChoice(saved); applyTheme(saved)
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => { try { if ((localStorage.getItem('vs-theme') || 'system') === 'system') applyTheme('system') } catch { applyTheme('system') } }
    mq.addEventListener?.('change', onChange)
    const close = (e: PointerEvent) => { if (!host.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => { mq.removeEventListener?.('change', onChange); document.removeEventListener('pointerdown', close) }
  }, [])
  const Current = options.find((o) => o.id === choice)?.Icon || Monitor
  return (
    <div ref={host} className="theme-host" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}>
      <button type="button" className="theme" aria-label={`Theme: ${choice}. Choose theme`} aria-haspopup="menu" aria-expanded={open} title="Choose theme" onClick={() => setOpen(!open)}>
        <Current size={19} />
        <span className="theme-label">{options.find((o) => o.id === choice)?.label}</span>
      </button>
      {open && (
        <div className="theme-menu" role="menu" aria-label="Theme">
          {options.map(({ id, label, Icon }) => (
            <button key={id} type="button" role="menuitemradio" aria-checked={choice === id} onClick={() => {
              setChoice(id); applyTheme(id); setOpen(false)
              try { localStorage.setItem('vs-theme', id); localStorage.setItem('vs-mode', id === 'dark' ? 'night' : id === 'light' ? 'day' : matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day') } catch {}
            }}>
              <Icon size={17} /> {label} {choice === id && <Check size={16} className="ml-auto" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
