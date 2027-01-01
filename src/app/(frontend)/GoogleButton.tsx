'use client'
import { useEffect, useRef, useState } from 'react'
import { signIn } from 'next-auth/react'
import { openPreviewOAuth, waitForPreviewOAuthSession } from '@/lib/preview-oauth-browser'
export default function GoogleButton() {
  const ctrl = useRef<AbortController | null>(null),
    [msg, set] = useState(''),
    [ready, enable] = useState(false)
  useEffect(() => {
    fetch('/workspace')
      .then((r) => r.json())
      .then((r) => enable(r.google))
      .catch(() => {})
    return () => ctrl.current?.abort()
  }, [])
  return (
    <>
      <button
        type="button"
        className="btn outlineBtn w-full"
        onClick={async () => {
          if (!ready) return set('Google sign-in needs configuration. Use email for now.')
          ctrl.current?.abort()
          const controller = (ctrl.current = new AbortController())
          try {
            if (window.top === window) return await signIn('google', { redirectTo: '/dashboard' })
            const secret = await openPreviewOAuth()
            set('Complete sign-in in the Google window.')
            const result = await waitForPreviewOAuthSession(secret, controller.signal)
            if (result === 'complete') location.replace('/dashboard')
            else if (result === 'expired') set('Sign-in expired. Please retry.')
          } catch {
            set('Google sign-in unavailable. Try email or the published site.')
          }
        }}
      >
        <b>G</b> Continue with Google
      </button>
      {msg && (
        <div role="status" className="text-sm">
          {msg}
        </div>
      )}
    </>
  )
}
