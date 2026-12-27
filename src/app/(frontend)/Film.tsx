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
        aria-label="VyapaarSetu launch film"
        onClose={() => movie.current?.pause()}
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close()
        }}
      >
        <div className="flex justify-between items-center p-5">
          <strong>VyapaarSetu · The film</strong>
          <div className="flex gap-5">
            <a href="https://raw.githubusercontent.com/KARTIKEYSINGH009/vyapaarsetu-frontend/main/public/vyapaarsetu.mp4" download aria-label="Download film">
              <Download size={20} />
            </a>
            <button onClick={() => modal.current?.close()} aria-label="Close film">
              <X size={22} />
            </button>
          </div>
        </div>
        <video
          ref={movie}
          src="https://raw.githubusercontent.com/KARTIKEYSINGH009/vyapaarsetu-frontend/main/public/vyapaarsetu.mp4"
          className="film-video aspect-video w-full max-h-[72dvh]"
          playsInline
          controls
          preload="none"
          aria-label="Six agents pool a 1,000-jar order and save ₹1,100 in a simulation. Instrumental music only."
        />
      </dialog>
    </>
  )
}
