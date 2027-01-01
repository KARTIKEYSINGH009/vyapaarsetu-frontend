'use client'
import { useState } from 'react'
import { Brand } from './Home'

export default function Recovery({ reset = false }: { reset?: boolean }) {
  const [state, setState] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <main className="wrap py-10">
      <Brand />
      <section className="max-w-xl py-16 space-y-6">
        <h1>{reset ? 'Set a new password' : 'Forgot password?'}</h1>
        <p>
          {reset
            ? 'Choose a password of at least 8 characters. Other sessions will be signed out.'
            : 'Enter your account email. If an account exists and email is configured, a reset link will be sent.'}
        </p>
        <form
          className="space-y-5"
          onSubmit={async (event) => {
            event.preventDefault()
            setBusy(true)
            setState('')
            const data = Object.fromEntries(new FormData(event.currentTarget))
            const body = reset
              ? { token: new URLSearchParams(location.search).get('token') || '', newPassword: data.password }
              : { email: data.email }
            try {
              const response = await fetch(reset ? '/api/auth/reset-password' : '/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
              })
              const result = await response.json().catch(() => ({}))
              if (!response.ok) throw new Error(result.message || result.error || 'Please try again.')
              setState(reset ? 'Password updated. Sign in with your new password.' : result.message)
              if (reset) setTimeout(() => location.assign('/login'), 1200)
            } catch (error) {
              setState(error instanceof Error ? error.message : 'Please try again.')
            } finally {
              setBusy(false)
            }
          }}
        >
          {reset ? (
            <label className="field">
              New password
              <input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" />
            </label>
          ) : (
            <label className="field">
              Email address
              <input name="email" type="email" required maxLength={160} autoComplete="email" />
            </label>
          )}
          {state && <p role="status">{state}</p>}
          <button className="btn orange" disabled={busy}>
            {busy ? 'One moment…' : reset ? 'Update password' : 'Request reset link'}
          </button>
        </form>
        <a href="/login">Back to sign in</a>
      </section>
    </main>
  )
}
