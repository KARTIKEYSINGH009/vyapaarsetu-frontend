import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import { BodyCustomCode, renderHeadCustomCode } from '@/lib/make-custom-code'
import { makeSiteSettings, sanitizeHtmlAttribute } from '@/lib/make-site-settings'
import './styles.css'

const defaultTitle = 'VyapaarSetu — Your personal AI team for any business'
const title = makeSiteSettings.title ?? defaultTitle
const description = 'Any business. Your own AI team. VyapaarSetu connects supply and demand for owners without connections, knowledge or people. Simulated suppliers and matches today; no real orders.'
const favicon = makeSiteSettings.icons?.icon ?? '/favicon.svg'
const socialImage = makeSiteSettings.openGraph?.image ?? '/team-intact.webp'
const googleAnalyticsId = sanitizeHtmlAttribute(makeSiteSettings.analytics?.googleAnalyticsId)

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://vyapaarsetu-ai.vercel.app'),
  alternates: { canonical: '/' },
  title,
  description,
  robots: { index: true, follow: true },
  icons: favicon ? { icon: favicon } : undefined,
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
  const language = sanitizeHtmlAttribute(makeSiteSettings.language) || 'en'
    const customScripts = makeSiteSettings.customScripts

  return (
    <html lang={language} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("vs-theme");if(t!=="system"&&t!=="light"&&t!=="dark")t=localStorage.getItem("vs-mode")==="night"?"dark":localStorage.getItem("vs-mode")==="day"?"light":"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=t;document.documentElement.dataset.mode=d?"night":"day";document.documentElement.style.colorScheme=d?"dark":"light"}catch{}`,
          }}
        />
        {renderHeadCustomCode(customScripts?.headStart, 'head-start')}
        {renderHeadCustomCode(customScripts?.headEnd, 'head-end')}
      </head>
      <body className="min-h-screen antialiased">
        <BodyCustomCode html={customScripts?.bodyStart} />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div id="root" tabIndex={-1}>
          {children}
        </div>
        {googleAnalyticsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="figma-google-analytics" strategy="afterInteractive">
              {`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(googleAnalyticsId)});
`}
            </Script>
          </>
        )}
        <BodyCustomCode html={customScripts?.bodyEnd} />
      </body>
    </html>
  )
}
