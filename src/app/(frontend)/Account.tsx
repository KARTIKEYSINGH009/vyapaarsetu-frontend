'use client'
import GoogleButton from './GoogleButton'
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
    <main className="grid min-h-dvh lg:grid-cols-2 p-4 md:p-6 gap-6">
      <section className="flex flex-col items-start p-3 md:p-7">
        <div className="flex justify-between items-center w-full">
          <Brand />
          <Theme />
        </div>
        <form
          className="m-auto w-full max-w-[410px] py-14 space-y-5"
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
          <h1 className="!text-[clamp(46px,5vw,74px)] !leading-[1.05]">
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
          <p className="mb-8">
            {signup ? 'Create your business workspace.' : 'Sign in to your business workspace.'}
          </p>
          <GoogleButton />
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
              minLength={8}
              maxLength={128}
              required
              placeholder={signup ? 'At least 8 characters' : 'Your password'}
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
          {signup && (
            <label className="flex items-start gap-3 text-sm">
              <input name="terms" type="checkbox" required className="mt-1" />
              <span>
                I agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.
              </span>
            </label>
          )}
          {!signup && (
            <a className="block text-right text-sm font-medium text-[var(--accent)]" href="/forgot-password">
              Forgot password?
            </a>
          )}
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
            <a className="font-semibold text-[var(--accent)]" href={signup ? '/login' : '/signup'}>
              {signup ? 'Sign in' : 'Create account'}
            </a>
          </div>
          <a
            href="/preview"
            className="block text-center font-medium text-sm text-[var(--accent)]"
          >
            Explore a sample dashboard
          </a>
        </form>
      </section>
      <section className="hidden lg:flex flex-col justify-center rounded-[40px] bg-[#ffe4d5] overflow-hidden text-center">
        <h2>
          Any business.
          <br />
          Your own <em>team.</em>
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
