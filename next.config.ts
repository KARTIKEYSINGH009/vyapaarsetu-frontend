import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  enablePrerenderSourceMaps: false,
  async redirects() {
    return [
      { source: '/judge-demo', destination: '/preview', permanent: false },
      { source: '/agent-flow', destination: '/dashboard', permanent: false },
      { source: '/app', destination: '/dashboard', permanent: false },
      { source: '/onboarding', destination: '/dashboard', permanent: false },
    ]
  },
  async headers() {
    return [{
      source: '/:file(body0.webp|body1.webp|body2.webp|body3.webp|body4.webp|body5.webp|voyage.webp|team.webp|alps.webp|founder.webp|vyapaarsetu.mp4)',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
    }, {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob:; connect-src 'self' https:; worker-src 'self' blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'" },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), payment=(), microphone=(self)' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
      ],
    }]
  },
}
export default nextConfig
