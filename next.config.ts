import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  enablePrerenderSourceMaps: false,
  async redirects() {
    return [
      { source: '/judge-demo', destination: '/onboarding', permanent: false },
      { source: '/preview', destination: '/onboarding', permanent: false },
      { source: '/agent-flow', destination: '/workspace', permanent: false },
      { source: '/dashboard', destination: '/workspace', permanent: false },
      { source: '/app', destination: '/workspace', permanent: false },
    ]
  },
  async rewrites() {
    const spa = '/figma-app/index.html'
    return { beforeFiles: [
      { source: '/', destination: spa },
      { source: '/onboarding', destination: spa },
      { source: '/workspace', destination: spa },
      { source: '/workspace/:section', destination: spa },
      { source: '/login', destination: spa },
      { source: '/signup', destination: spa },
      { source: '/reset-password', destination: spa },
      { source: '/privacy', destination: spa },
      { source: '/terms', destination: spa },
      { source: '/contact', destination: spa },
    ], afterFiles: [], fallback: [{ source: '/:path*', destination: spa }] }
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob:; connect-src 'self' https:; worker-src 'self' blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'" },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), payment=(), microphone=(self)' },
      ],
    }]
  },
}
export default nextConfig
