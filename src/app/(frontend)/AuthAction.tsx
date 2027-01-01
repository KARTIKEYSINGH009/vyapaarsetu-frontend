'use client'
import { useState } from 'react'
import Theme from './Theme'
import { Brand } from './Home'
import Mascot from './Mascot'
export default function AuthAction({kind}:{kind:'verify'|'reset'|'forgot'|'invite'}){
 const [msg,setMsg]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false)
 const title={verify:'Verify email.',reset:'Reset password.',forgot:'Forgot password?',invite:'Join workspace.'}[kind]
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setErr('');setMsg('')
  const fd=new FormData(e.currentTarget), token=new URLSearchParams(location.search).get('token')||new URLSearchParams(location.search).get('invite')||''
  const url={verify:'/api/auth/verify-email',reset:'/api/auth/reset-password',forgot:'/api/auth/forgot-password',invite:'/api/workspaces/invites/accept'}[kind]
  const body=kind==='forgot'?{email:fd.get('email')}:kind==='reset'?{token,newPassword:fd.get('password')}:{token}
  try{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Try again.')
   setMsg(kind==='forgot'?'If an account exists, a reset link will be sent. Email is sent only when the provider is configured.':kind==='verify'?'Email verified. You can continue to your workspace.':kind==='reset'?'Password reset. Sign in with your new password.':'Invite accepted. Opening your workspace.')
   if(kind==='invite')setTimeout(()=>location.replace('/dashboard'),700)
  }catch(x){setErr(x instanceof Error?x.message:'Try again.')}finally{setBusy(false)}
 }
 return <main id="main" className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col p-5 md:p-8">
  <div className="flex items-center justify-between"><Brand/><Theme/></div>
  <section className="m-auto grid w-full items-center gap-10 py-12 md:grid-cols-[1fr_320px]">
   <form onSubmit={submit} className="max-w-[460px] space-y-4">
    <h1 className="!text-[clamp(44px,6vw,72px)] !leading-[1.02]">{title}</h1>
    <p className="text-stone-500">{kind==='forgot'?'Enter your account email.':kind==='verify'?'Confirm this email, or resend the link below.':kind==='reset'?'Choose a new password of at least 10 characters.':'Accept this single-use workspace invite. Sign in with the invited, verified email first.'}</p>
    {(kind==='forgot'||kind==='verify')&&<label className="field">Email address<input name="email" type="email" required={kind==='forgot'} autoComplete="email" placeholder="you@company.com"/></label>}
    {kind==='reset'&&<label className="field">New password<input name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" placeholder="At least 10 characters"/></label>}
    {err&&<div role="alert" className="text-red-700">{err}</div>}{msg&&<div role="status" className="text-green-800">{msg}</div>}
    <button disabled={busy} className="btn orange auth-primary w-full">{busy?'One moment…':kind==='forgot'?'Send reset link':kind==='reset'?'Reset password':kind==='verify'?'Verify email':'Accept invite'}</button>
    {kind==='verify'&&<button type="button" disabled={busy} className="btn outlineBtn auth-primary w-full" onClick={async()=>{const email=(document.querySelector('input[name=email]') as HTMLInputElement)?.value;if(!email){setErr('Enter your email to resend the link.');return}setBusy(true);setErr('');try{const r=await fetch('/api/auth/resend-verification',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Try again.');setMsg('If an unverified account exists, a verification link will be sent. Email is sent only when the provider is configured.')}catch(x){setErr(x instanceof Error?x.message:'Try again.')}finally{setBusy(false)}}}>Resend verification link</button>}
    <p className="text-sm"><a className="font-semibold text-[#cd3912]" href="/login">Back to sign in</a></p>
   </form>
   <div className="mx-auto w-64 md:w-80"><Mascot index={2}/></div>
  </section>
 </main>
}
