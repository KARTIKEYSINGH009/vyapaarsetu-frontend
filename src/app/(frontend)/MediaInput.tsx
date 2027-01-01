'use client'
import { Paperclip } from 'lucide-react'
import { useRef, useState } from 'react'
import { request } from './request'
function event(target: HTMLMediaElement, type: string) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error()), 12000)
    target.addEventListener(
      type,
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true },
    )
    target.onerror = () => reject(Error())
  })
}
function jpeg(source: CanvasImageSource, w: number, h: number) {
  const c = document.createElement('canvas'),
    scale = Math.min(1, 960 / Math.max(w, h))
  c.width = w * scale
  c.height = h * scale
  c.getContext('2d')!.drawImage(source, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.75)
}
export default function MediaInput({
  enabled,
  voice,
  attach,
  fill,
  warn,
}: {
  enabled: boolean
  voice: boolean
  attach: (m: { label: string; images: string[] }) => void
  fill: (s: string) => void
  warn: (s: string) => void
}) {
  const ref = useRef<HTMLInputElement>(null),
    [busy, set] = useState(false)
  async function pick(file: File) {
    warn('')
    if (
      ![
        'image/jpeg',
        'image/png',
        'image/webp',
        'video/mp4',
        'video/webm',
        'audio/webm',
        'audio/ogg',
        'audio/mp4',
      ].includes(file.type)
    )
      return warn('Unsupported attachment format.')
    if (file.size > 30000000) return warn('Use a file below 30 MB.')
    set(true)
    const url = URL.createObjectURL(file)
    try {
      const images: string[] = []
      if (file.type.startsWith('audio/')) {
        if (!voice || file.size > 1400000)
          return warn('Connect Whisper and select an audio WebM, MP4 or OGG under 1.4 MB.')
        if (!confirm('Send this recording to Whisper for transcription?')) return
        const audio = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = reject
          reader.readAsDataURL(file)
        })
        fill((await request({ action: 'service', tool: 'voice', audio })).text.slice(0, 3500))
        return
      }
      if (!enabled)
        return warn(
          'Image and video analysis requires a connected vision model and AI enabled under Tools.',
        )
      if (file.type.startsWith('image/')) {
        const bitmap = await createImageBitmap(file)
        images.push(jpeg(bitmap, bitmap.width, bitmap.height))
        bitmap.close()
      } else {
        const v = document.createElement('video')
        v.muted = true
        v.src = url
        await event(v, 'loadedmetadata')
        for (let i = 0; i < 5; i++) {
          const ready = event(v, 'seeked')
          v.currentTime = (v.duration * (i + 0.5)) / 5
          await ready
          images.push(jpeg(v, v.videoWidth, v.videoHeight))
        }
      }
      attach({
        label: file.name.slice(0, 80) + (images.length > 1 ? ' (5 frames, no sound)' : ''),
        images,
      })
    } catch {
      warn('Unable to read that file. Check format and connection.')
    } finally {
      set(false)
      URL.revokeObjectURL(url)
    }
  }
  return (
    <>
      <input
        ref={ref}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/webm,audio/ogg,audio/mp4"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) pick(file)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        disabled={busy}
        title="Attach image, video frames or voice note"
        onClick={() => ref.current?.click()}
      >
        {busy ? '…' : <Paperclip />}
      </button>
    </>
  )
}
