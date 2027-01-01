import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Personal setup · VyapaarSetu",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
