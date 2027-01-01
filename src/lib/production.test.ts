import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { matchListings, type BridgeListing } from './bridge-matches'

const read = (path: string) => readFileSync(path, 'utf8')

test('production assets have complete encoded parts and manifest entries', () => {
  const manifest = JSON.parse(read('assets.manifest.json'))
  for (const target of [
    'public/body0.webp', 'public/body1.webp', 'public/body2.webp', 'public/body3.webp',
    'public/body4.webp', 'public/body5.webp', 'public/team.webp', 'public/voyage.webp',
    'public/founder.webp', 'public/hero-ask-once.webp', 'public/vyapaarsetu.mp4', 'src/data/postal.json',
  ]) {
    assert.ok(manifest[target]?.sha256, target)
    assert.ok(existsSync(`${target}.b64.part001`), target)
  }
})

test('legal, contact and recovery routes exist and homepage is indexable', () => {
  for (const path of [
    'src/app/(frontend)/privacy/page.tsx',
    'src/app/(frontend)/terms/page.tsx',
    'src/app/(frontend)/contact/page.tsx',
    'src/app/(frontend)/forgot-password/page.tsx',
    'src/app/(frontend)/reset-password/page.tsx',
  ]) assert.ok(existsSync(path), path)
  assert.match(read('.figma/make/site.json'), /"index": true/)
  assert.match(read('src/app/(frontend)/layout.tsx'), /robots: \{ index: true/)
  assert.equal(existsSync('public/robots.txt'), false)
})

test('signup consent is explicit and profile publishes real listings', () => {
  assert.match(read('src/app/(frontend)/Account.tsx'), /name="terms" type="checkbox" required/)
  const workspace = read('src/app/(frontend)/workspace/route.ts')
  assert.doesNotMatch(workspace, /termsAccepted: true/)
  assert.match(workspace, /publishProfileListings/)
  assert.match(workspace, /data\.publishListings === true/)
  assert.match(read('src/app/(frontend)/Onboarding.tsx'), /Show my offer and need/)
  assert.match(workspace, /simulated: false/)
  assert.match(workspace, /assertSameOrigin\(req\)/)
  assert.match(workspace, /safeReadJson<Record<string, unknown>>\(req, 2 \* 1024 \* 1024\)/)
})

test('mutating API routes carry origin and rate-limit controls', () => {
  const routeFiles: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.name === 'route.ts') routeFiles.push(path)
    }
  }
  walk('src/app/api')
  for (const path of routeFiles) {
    const source = read(path)
    if (!/export async function (POST|PATCH|DELETE|PUT)/.test(source)) continue
    if (path.endsWith('agent/judge-demo/route.ts')) continue
    assert.match(source, /assertSameOrigin|guardLegacy/, `${path} origin`)
    assert.match(source, /enforceRateLimit|checkRateLimit|guardLegacy/, `${path} rate limit`)
  }
})

test('Hindi matching and unit synonyms work', () => {
  const base: BridgeListing = {
    id: 'need', workspaceId: 'a', side: 'demand', ownerName: 'A', title: 'मुझे कपड़ा चाहिए',
    category: 'Textiles', description: '', keywords: ['कपड़ा'], quantity: 500, minQuantity: null,
    unit: 'मीटर', unitPaise: 12000, location: 'Indore, Madhya Pradesh', remote: false,
    language: 'hi', simulated: false, status: 'open',
  }
  const offer: BridgeListing = {
    ...base, id: 'offer', workspaceId: 'b', side: 'supply', ownerName: 'B',
    title: 'Cotton fabric', keywords: ['fabric'], quantity: 600, unit: 'metre', unitPaise: 11000,
  }
  const matches = matchListings(base, [offer])
  assert.equal(matches.length, 1)
  assert.match(matches[0].reasons.join(' '), /Category overlap/)
})

test('provider readiness and production runbook are documented', () => {
  const env = read('.env.example')
  for (const key of ['OBSCURA_CDP_URL', 'OBSCURA_CDP_TOKEN', 'WHISPER_API_URL', 'BREVO_API_KEY', 'GMAIL_REFRESH_TOKEN']) {
    assert.match(env, new RegExp(key))
  }
  assert.match(read('docs/PRODUCTION.md'), /verified backup/)
  assert.match(read('src/app/api/health/route.ts'), /whatsappOwnerSendReady/)
  assert.match(read('src/lib/integrations.ts'), /per-workspace Gmail OAuth/)
  assert.match(read('src/app/api/auth/register/route.ts'), /isPlatformAdmin = false/)
})
