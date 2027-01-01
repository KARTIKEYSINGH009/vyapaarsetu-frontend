import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Sign in · VyapaarSetu",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
