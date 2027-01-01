'use client'
import { useRef, useState, useEffect } from 'react'
import { Mic, Square } from 'lucide-react'
import { request } from './request'
export default function VoiceInput({
  fill,
  live,
  warn,
}: {
  fill: (s: string) => void
  live: boolean
  warn: (s: string) => void
}) {
  const [on, set] = useState(false),
    stop = useRef<() => void>(() => {})
  useEffect(() => () => stop.current(), [])
  async function toggle() {
    if (on) return stop.current()
    warn('')
    try {
      const w = window as Window & { SpeechRecognition?: any; webkitSpeechRecognition?: any }
      const Speech = w.SpeechRecognition || w.webkitSpeechRecognition
      if (Speech) {
        const input = new Speech()
        input.lang = localStorage.getItem('vs-language') === 'hi' ? 'hi-IN' : 'en-IN'
        input.onresult = (e: { results: { transcript: string }[][] }) =>
          fill(e.results[0][0].transcript)
        input.onend = () => set(false)
        input.onerror = () => warn('No voice detected. Try typing instead.')
        stop.current = () => input.stop()
        input.start()
        set(true)
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      stop.current = () => {
        if (rec.state === 'recording') rec.stop()
        stream.getTracks().forEach((track) => track.stop())
        set(false)
      }
      rec.ondataavailable = async (e) => {
        const reader = new FileReader()
        reader.onload = () =>
          request({ action: 'service', tool: 'voice', audio: reader.result })
            .then((r) => fill(r.text))
            .catch(() => warn('Transcription unavailable.'))
        reader.readAsDataURL(e.data)
      }
      rec.start()
      set(true)
      setTimeout(() => {
        if (rec.state === 'recording') stop.current()
      }, 30000)
    } catch {
      warn('Microphone unavailable. Use the keyboard instead.')
    }
  }
  return (
    <button
      type="button"
      title={on ? 'Stop recording' : live ? 'Voice first · Whisper fallback' : 'Voice input'}
      aria-label={on ? 'Stop recording' : 'Start voice input'}
      aria-pressed={on}
      onClick={toggle}
    >
      {on ? <Square size={17} fill="currentColor" /> : <Mic size={19} />}
    </button>
  )
}
