import React from 'react'
import type { Metadata } from 'next'
import './styles.css'

const title = 'VyapaarSetu — Your personal AI team for any business'
const description = 'Any business. Your own AI team. VyapaarSetu connects supply and demand for owners without connections, knowledge or people. Simulated suppliers and matches today; no real orders.'
const socialImage = '/team-original-sticked-v3.webp'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://vyapaarsetu-ai.vercel.app'),
  alternates: { canonical: '/' },
  title,
  description,
  robots: { index: true, follow: true },
  icons: { icon: '/favicon.svg' },
  openGraph: {
    type: 'website',
    siteName: 'VyapaarSetu',
    url: '/',
    title,
    description,
    images: [{ url: socialImage, alt: 'The six VyapaarSetu AI agents' }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [socialImage],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("vs-theme");if(t!=="system"&&t!=="light"&&t!=="dark")t=localStorage.getItem("vs-mode")==="night"?"dark":localStorage.getItem("vs-mode")==="day"?"light":"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=t;document.documentElement.dataset.mode=d?"night":"day";document.documentElement.style.colorScheme=d?"dark":"light"}catch{}`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div id="root" tabIndex={-1}>
          {children}
        </div>
      </body>
    </html>
  )
}
