'use client'
import { useEffect, useRef } from 'react'

// Draw behind the conversation, with a separate narrow collision surface on the composer.
export default function Weather({ ball }: { ball: React.RefObject<HTMLElement | null> }) {
  const scene = useRef<HTMLCanvasElement>(null),
    bank = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const sky = scene.current!,
      ridge = bank.current!,
      track = ridge.parentElement!,
      area = track.closest('.talk') as HTMLElement
    const c = sky.getContext('2d')!,
      b = ridge.getContext('2d')!,
      reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const heights = Array.from(
      { length: 150 },
      (_, i) => 4 + Math.sin(i * 0.22) * 1.4 + Math.random() * 1.7,
    )
    const flakes = Array.from({ length: 198 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.45 + Math.random() ** 3 * 3.2,
      phase: Math.random() * 6.28,
    }))
    let width = 0,
      height = 0,
      frame = 0,
      last = 0,
      wind = 0,
      goal = 0,
      pressed = false
    const orb = ball.current!,
      man = orb.querySelector('svg')!
    let x = 0,
      y = 0,
      vx = 0,
      vy = 0,
      radius = 0,
      angle = 0,
      stamp = 0,
      edge = false,
      ground = 0,
      offset = 0
    function paint() {
      orb.hidden = !radius
      orb.style.width = orb.style.height = radius * 2 + 'px'
      orb.style.left = x + 'px'
      orb.style.transform = `translate(-50%,${-y}px) rotate(${radius >= 18 ? 0 : angle}rad)`
      man.style.display = radius >= 18 ? 'block' : 'none'
    }
    const spray: { x: number; y: number; vx: number; vy: number; life: number }[] = []
    function scatter(count: number) {
      if (reduce) return
      for (let i = 0; i < count && spray.length < 90; i++)
        spray.push({
          x: x + offset,
          y: ground - 6,
          vx: (Math.random() - 0.5) * 145 + vx * 0.16,
          vy: -Math.random() * 140,
          life: 0.35 + Math.random() * 0.35,
        })
    }
    function scoop() {
      const pos = (x / track.clientWidth) * 149
      let mass = 0
      heights.forEach((h, i) => {
        if (Math.abs(i - pos) < 5) {
          mass += h
          heights[i] = 0
        }
      })
      if (mass > 2) scatter(Math.min(8, Math.ceil(mass / 4)))
      radius = Math.min(20, Math.sqrt(radius * radius + mass * 0.38))
    }
    function resize() {
      const r = area.getBoundingClientRect()
      const bounds = track.getBoundingClientRect()
      ground = bounds.bottom - r.top
      offset = bounds.left - r.left
      width = r.width
      height = r.height
      const scale = Math.min(devicePixelRatio, 2)
      sky.width = width * scale
      sky.height = height * scale
      sky.style.left = r.left + 'px'
      sky.style.top = r.top + 'px'
      sky.style.width = width + 'px'
      sky.style.height = height + 'px'
      c.scale(scale, scale)
      ridge.width = track.clientWidth * scale
      ridge.height = 20 * scale
      b.scale(scale, scale)
      if (reduce) draw(0)
    }
    function snowbank() {
      b.clearRect(0, 0, track.clientWidth, 20)
      const g = b.createLinearGradient(0, 5, 0, 20)
      g.addColorStop(0, 'white')
      g.addColorStop(0.66, '#f7fdff')
      g.addColorStop(1, '#bed6ed')
      b.fillStyle = g
      b.beginPath()
      b.moveTo(0, 20)
      heights.forEach((h, i) => b.lineTo((i * track.clientWidth) / 149, 20 - h))
      b.lineTo(track.clientWidth, 20)
      b.fill()
    }
    function draw(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      wind += (goal - wind) * dt * 3
      c.clearRect(0, 0, width, height)
      for (const f of flakes) {
        const wave = Math.sin(now * 0.001 + f.phase)
        f.x = (1 + f.x + ((wave * 13 + wind * f.r + 6) * dt) / Math.max(width, 1)) % 1
        f.y += (dt * (19 + f.r * 18)) / Math.max(height, 1)
        const index = Math.round(((f.x * width - offset) / track.clientWidth) * 149)
        if (index >= 0 && index < 150 && Math.abs(f.y * height - ground + heights[index] + 4) < 3) {
          for (let j = Math.max(0, index - 3); j <= Math.min(149, index + 3); j++)
            heights[j] = Math.min(16, heights[j] + f.r * (1 - Math.abs(j - index) / 4))
          f.y = 2
        }
        if (f.y > 1) {
          f.y = 0
          f.x = Math.random()
        }
        c.fillStyle = `rgba(255,255,255,${0.42 + f.r * 0.12 + wave * 0.09})`
        c.beginPath()
        c.arc(f.x * width, f.y * height, f.r, 0, Math.PI * 2)
        c.fill()
      }
      for (let i = 1; i < 150; i++) {
        const diff = (heights[i] - heights[i - 1]) * dt * 2
        heights[i] -= diff
        heights[i - 1] += diff
      }
      for (let i = spray.length - 1; i >= 0; i--) {
        const p = spray[i]
        p.life -= dt
        if (p.life <= 0) {
          spray.splice(i, 1)
          continue
        }
        p.vy += 510 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        c.fillStyle = `rgba(255,255,255,${Math.min(1, p.life * 3)})`
        c.beginPath()
        c.arc(p.x, p.y, 1.6, 0, Math.PI * 2)
        c.fill()
      }
      if (radius && !pressed) {
        x += vx * dt
        angle += (vx * dt) / radius
        vy -= 980 * dt
        y += vy * dt
        if (!edge && (x < 0 || x > track.clientWidth)) {
          edge = true
          scatter(24)
        }
        if (!edge && y <= 0) {
          y = 0
          if (vy < -90) scatter(15)
          vy = Math.abs(vy) > 70 ? -vy * 0.38 : 0
          vx *= Math.exp(-5 * dt)
          if (Math.abs(vx) > 1) scoop()
        }
        if (y < -260) {
          radius = 0
          edge = false
        }
        paint()
      }
      snowbank()
      if (!reduce) frame = requestAnimationFrame(draw)
    }
    function down(e: PointerEvent) {
      track.setPointerCapture(e.pointerId)
      pressed = true
      edge = false
      const rect = track.getBoundingClientRect()
      x = e.clientX - rect.left
      y = Math.max(0, rect.bottom - e.clientY - radius)
      vx = vy = 0
      radius = Math.max(8, radius)
      stamp = e.timeStamp
      scoop()
      paint()
    }
    function up(e: PointerEvent) {
      if (!pressed) return
      pressed = false
      if (e.timeStamp - stamp > 90) vx = vy = 0
      if (reduce) {
        y = 0
        if (x < 0 || x > track.clientWidth) radius = 0
        paint()
        snowbank()
      }
    }
    function move(e: PointerEvent) {
      goal = (e.clientX / innerWidth - 0.5) * 65
      if (!pressed) return
      const rect = track.getBoundingClientRect(),
        nx = e.clientX - rect.left,
        ny = Math.max(0, rect.top - e.clientY),
        dt = Math.max(0.012, (e.timeStamp - stamp) / 1000)
      stamp = e.timeStamp
      vx = Math.max(-650, Math.min(650, (nx - x) / dt))
      vy = Math.max(-550, Math.min(550, (ny - y) / dt))
      angle += (nx - x) / radius
      x = nx
      y = ny
      if (y < 8) scoop()
      paint()
      if (reduce) snowbank()
    }
    function key(e: KeyboardEvent) {
      if (!['ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(e.key)) return
      e.preventDefault()
      if (!radius) {
        radius = 8
        x = track.clientWidth / 2
      }
      if (e.key.startsWith('Arrow')) x += e.key === 'ArrowLeft' ? -22 : 22
      else vy = 420
      scoop()
      paint()
      if (reduce) upStatic()
    }
    function upStatic() {
      if (x < 0 || x > track.clientWidth) radius = 0
      paint()
      snowbank()
    }
    track.addEventListener('keydown', key)
    const observer = new ResizeObserver(resize)
    observer.observe(area)
    observer.observe(track)
    resize()
    if (!reduce) draw(0)
    track.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      track.removeEventListener('keydown', key)
      track.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [])
  return (
    <>
      <canvas aria-hidden ref={scene} className="pointer-events-none fixed -z-10" />
      <canvas
        aria-hidden
        ref={bank}
        className="pointer-events-none absolute bottom-1 left-0 w-full h-5 rounded-b-lg drop-shadow-sm"
      />
    </>
  )
}
