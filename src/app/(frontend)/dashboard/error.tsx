'use client'
import { request } from '../request'
export default function Recovery() {
  return (
    <main className="max-w-xl mx-auto py-24 px-6 space-y-5">
      <h2>Workspace unavailable</h2>
      <p>We couldn’t load your records. Retry before repeating a business decision.</p>
      <button className="btn black" onClick={() => location.reload()}>
        Retry
      </button>
      <button
        className="chip ml-4"
        onClick={async () => {
          await request({ action: 'logout' })
          location.replace('/login')
        }}
      >
        Sign out
      </button>
    </main>
  )
}
