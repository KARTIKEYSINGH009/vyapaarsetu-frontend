'use client'
import { Play, X, Download } from 'lucide-react'
import { useRef } from 'react'
export default function Film() {
  const modal = useRef<HTMLDialogElement>(null),
    movie = useRef<HTMLVideoElement>(null)
  return (
    <>
      <button
        className="btn outlineBtn"
        onClick={() => {
          modal.current?.showModal()
          movie.current?.play().catch(() => {})
        }}
      >
        <Play size={16} fill="currentColor" />
        Watch film <span className="text-sm opacity-60">0:36</span>
      </button>
      <dialog
        className="film"
        ref={modal}
        aria-modal="true" aria-labelledby="film-title"
        onClose={() => movie.current?.pause()}
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close()
        }}
      >
        <div className="flex justify-between items-center p-5">
          <strong id="film-title">VyapaarSetu · The film</strong>
          <div className="flex gap-5">
            <a href="/vyapaarsetu.mp4" download aria-label="Download film">
              <Download size={20} />
            </a>
            <button onClick={() => modal.current?.close()} aria-label="Close film">
              <X size={22} />
            </button>
          </div>
        </div>
        <video
          ref={movie}
          src="/vyapaarsetu.mp4"
          className="aspect-video w-full max-h-[75dvh]"
          playsInline
          controls
          preload="metadata"
          poster="/team-original-sticked-v3.webp"
          aria-label="Six agents pool a 1,000-jar order and save ₹1,100 in a simulation. Instrumental music only."
        >
          <track kind="captions" src="/film-captions.vtt" srcLang="en" label="English captions" />
        </video>
        <details className="film-transcript">
          <summary>Film transcript</summary>
          <p>
            Instrumental music only, no spoken words. On screen, the six VyapaarSetu agents work
            a labelled simulated example: 1,000 food-grade jars, a ₹15.00 ceiling, Aster blocks a
            ₹15.40 offer with hidden freight, pooling reaches ₹13.90, and the owner approves a
            ₹1,100 saving. Simulated suppliers; no real order is placed.
          </p>
        </details>
      </dialog>
    </>
  )
}
