'use client'
import { useState } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import Theme from './Theme'
import { Brand } from './Home'
import { request } from './request'
import Mascot from './Mascot'
export default function Account({ signup = false }: { signup?: boolean }) {
  const [show, toggle] = useState(false),
    [busy, set] = useState(false),
    [error, warn] = useState('')
  return (
    <main className="account grid h-dvh lg:grid-cols-2 p-4 md:p-6 gap-6 overflow-hidden">
      <section className="flex flex-col items-start p-3 md:p-7">
        <div className="flex justify-between items-center w-full">
          <Brand />
          <Theme />
        </div>
        <form
          className="m-auto w-full max-w-[410px] py-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            set(true)
            warn('')
            try {
              await request({
                action: signup ? 'signup' : 'login',
                ...Object.fromEntries(new FormData(e.currentTarget)),
              })
              location.replace('/dashboard')
            } catch (e) {
              set(false)
              warn(e instanceof Error ? e.message : 'Try again.')
            }
          }}
        >
          <h1 className="!text-[clamp(40px,4vw,60px)] !leading-[1.02]">
            {signup ? (
              <>
                Join the <em>team.</em>
              </>
            ) : (
              <>
                Welcome <em>back.</em>
              </>
            )}
          </h1>
          <p className="mb-2">
            {signup ? 'Create your buying workspace.' : 'Sign in to your buying workspace.'}
          </p>
          {signup && (
            <label className="field">
              Your name
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={50}
                placeholder="Full name"
              />
            </label>
          )}
          {signup && (
            <>
              <label className="field">
                Business name
                <input name="businessName" autoComplete="organization" required maxLength={100} placeholder="Your business" />
              </label>
            </>
          )}
          <label className="field">
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="you@company.com"
            />
          </label>
          <label className="field relative">
            Password
            <input
              className="pr-14!"
              name="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              type={show ? 'text' : 'password'}
              minLength={10}
              maxLength={128}
              required
              placeholder={signup ? 'At least 10 characters' : 'Your password'}
            />
            <button
              type="button"
              className="absolute right-4 bottom-4"
              aria-label={show ? 'Hide password' : 'Show password'}
              onClick={() => toggle(!show)}
            >
              {show ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </label>
              <label className="flex gap-3 text-sm items-start">
                <input name="termsAccepted" type="checkbox" required className="mt-1" />
                <span>I accept the Terms and Privacy Policy.</span>
              </label>
          {error && (
            <div role="alert" className="text-red-700">
              {error}
            </div>
          )}
          <button disabled={busy} className="btn orange w-full">
            {busy ? 'One moment…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={19} />
          </button>
          <div className="text-center text-sm">
            {signup ? 'Already have an account?' : 'New here?'}{' '}
            <a className="underline font-semibold" href={signup ? '/login' : '/signup'}>
              {signup ? 'Sign in' : 'Create account'}
            </a>
          </div>
          <a
            href="/preview"
            className="block text-center font-medium text-sm underline underline-offset-4"
          >
            Explore a sample dashboard
          </a>
        </form>
      </section>
      <section className="account-panel hidden lg:flex flex-col justify-center rounded-[40px] bg-[#ffe4d5] overflow-hidden text-center">
        <h2>
          Small orders.
          <br />
          Big buying <em>power.</em>
        </h2>
        <div className="flex items-end justify-center -mx-10">
          {[0, 2, 4].map((i) => (
            <div className={i === 2 ? 'w-[42%] -mx-[9%]' : 'w-[35%]'} key={i}>
              <Mascot index={i} />
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
