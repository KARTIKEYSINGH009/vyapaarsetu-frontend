'use client'
import { useState } from 'react'
import { Brand } from '../Home'

export default function Contact() {
  const [state, setState] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <main className="wrap py-10">
      <Brand />
      <section className="max-w-2xl py-16 space-y-6">
        <h1>Contact</h1>
        <p>
          Send a product, privacy, account deletion or support message. It is saved for review;
          this form does not claim an email was delivered.
        </p>
        <form
          className="space-y-5"
          onSubmit={async (event) => {
            event.preventDefault()
            setBusy(true)
            setState('')
            const data = Object.fromEntries(new FormData(event.currentTarget))
            try {
              const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
              })
              const result = await response.json().catch(() => ({}))
              if (!response.ok) throw new Error(result.message || result.error || 'Could not save your message.')
              setState('Message saved for review.')
              event.currentTarget.reset()
            } catch (error) {
              setState(error instanceof Error ? error.message : 'Could not save your message.')
            } finally {
              setBusy(false)
            }
          }}
        >
          <label className="field">Name<input name="name" required maxLength={100} autoComplete="name" /></label>
          <label className="field">Email<input name="email" type="email" required maxLength={160} autoComplete="email" /></label>
          <label className="field">Message<textarea name="message" required maxLength={4000} rows={7} /></label>
          {state && <p role="status">{state}</p>}
          <button className="btn orange" disabled={busy}>{busy ? 'Saving…' : 'Send message'}</button>
        </form>
        <nav aria-label="Legal" className="flex gap-5 pt-6">
          <a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/">Home</a>
        </nav>
      </section>
    </main>
  )
}
