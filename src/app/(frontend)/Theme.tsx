'use client'
import { Moon, Sun } from 'lucide-react'
export default function Theme() {
  return (
    <button
      className="theme"
      aria-label="Switch light or dark mode"
      title="Switch theme"
      onClick={() => {
        const root = document.documentElement
        root.dataset.mode = root.dataset.mode === 'night' ? 'day' : 'night'
        try {
          localStorage.setItem('vs-mode', root.dataset.mode)
        } catch {}
      }}
    >
      <Moon size={19} />
      <Sun size={19} />
    </button>
  )
}
