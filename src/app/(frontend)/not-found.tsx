import Link from "next/link"
import type { Metadata } from "next"
export const metadata: Metadata = { title: "Page not found · VyapaarSetu", robots: { index: false, follow: false }, alternates: { canonical: null } }

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-2xl flex-col items-start justify-center px-[6%] py-16 text-left">
      <small>VyapaarSetu</small>
      <h1 className="mt-5 !text-[clamp(44px,6vw,80px)]">
        This page <em>is not here.</em>
      </h1>
      <p className="mt-5 max-w-[30em] !text-[18px] text-stone-500">
        The link may be old or mistyped. Your dashboard and personal setup are one tap away.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link className="btn black" href="/judge-demo">
          Set up your team
        </Link>
        <Link className="btn outlineBtn" href="/">
          Back to home
        </Link>
      </div>
    </main>
  )
}
