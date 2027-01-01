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
    <main id="main" className="grid min-h-dvh lg:grid-cols-2 p-4 md:p-6 gap-6">
      <section className="flex flex-col items-start p-3 md:p-7">
        <div className="flex justify-between items-center w-full">
          <Brand />
          <Theme />
        </div>
        <form
          className="m-auto w-full max-w-[410px] py-3 space-y-3"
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
          <h1 className="!text-[clamp(42px,4.2vw,60px)] !leading-[1.05]">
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
          <p className="mb-3">
            {signup ? 'Create your workspace.' : 'Sign in to your workspace.'}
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
          {signup && (<label className="field">Business name<input name="businessName" autoComplete="organization" required maxLength={100} placeholder="Your business" /></label>)}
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
              minLength={signup ? 10 : 8}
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
          {error && (
            <div role="alert" className="text-red-700">
              {error}
            </div>
          )}
          <button disabled={busy} className="btn orange auth-primary w-full">
            {busy ? 'One moment…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={19} />
          </button>
          {signup && <p className="text-center text-sm text-stone-500">By creating an account you agree to our <a className="font-semibold text-[#cd3912]" href="/terms">Terms</a> and <a className="font-semibold text-[#cd3912]" href="/privacy">Privacy</a>. Account is stored server-side in Neon; password is hashed, never in browser storage.</p>}
          {!signup && <div className="text-right text-sm"><a className="font-semibold text-[#cd3912]" href="/forgot-password">Forgot password?</a></div>}
          <div className="text-center text-sm">
            {signup ? 'Already have an account?' : 'New here?'}{' '}
            <a className="rounded-full bg-[#fa4e23]/10 px-3 py-1 font-semibold text-[#cd3912] hover:bg-[#fa4e23]/20" href={signup ? '/login' : '/signup'}>
              {signup ? 'Sign in' : 'Create account'}
            </a>
          </div>
          <a
            href="/judge-demo"
            className="group flex min-h-12 items-center gap-3 rounded-2xl border border-[#191815]/20 bg-white/70 px-3 py-2 text-left transition hover:border-[#fa4e23]"
          >
            <span className="flex shrink-0 -space-x-3" aria-hidden="true">
              {[2, 0, 4].map((i) => (
                <span key={i} className="w-9 shrink-0 transition group-hover:-translate-y-0.5">
                  <Mascot index={i} />
                </span>
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold tracking-tight">Explore a sample dashboard</span>
              <span className="block text-sm text-stone-500">See your agents work · No sign-in needed</span>
            </span>
            <ArrowRight size={18} className="shrink-0 transition group-hover:translate-x-0.5 group-hover:text-[#fa4e23]" />
          </a>
        </form>
      </section>
      <section className="hidden lg:flex flex-col justify-center overflow-hidden text-center">
        <h2>
          Both sides.
          <br />
          One <em>bridge.</em>
        </h2>
        <div className="flex items-end justify-center px-6">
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
