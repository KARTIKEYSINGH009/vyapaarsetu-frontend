import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseJudgeStory, inferRole } from './judge-knowledge'

test('H2: manual English fabric story parses quantity, item, ceiling', () => {
  const k = parseJudgeStory('I run a tailoring shop. I need 500 metres of cotton fabric, under ₹120 a metre including delivery and tax.')
  assert.equal(k.quantity, 500)
  assert.equal(k.item, 'cotton fabric')
  assert.equal(k.ceilingPaise, 12000)
})

test('H2: manual Hindi fabric story parses quantity, item, ceiling', () => {
  const k = parseJudgeStory('मैं सिले हुए कपड़े बनाती हूँ। मुझे 500 मीटर कॉटन कपड़ा चाहिए, डिलीवरी और टैक्स मिलाकर ₹120 प्रति मीटर से नीचे।')
  assert.equal(k.quantity, 500)
  assert.match(k.item, /कपड़ा/)
  assert.equal(k.ceilingPaise, 12000)
  assert.equal(inferRole('I make stitched garments'), 'Manufacturer')
})

test('C1/H1: every legacy route is guarded and no-store', () => {
  const routes = ['approval', 'approve', 'audit', 'intent', 'negotiate', 'pool/join', 'quotes', 'reject']
  for (const r of routes) {
    const src = readFileSync(`src/app/api/${r}/route.ts`, 'utf8')
    assert.match(src, /guardLegacy\(request/, r)
    assert.match(src, /NO_STORE/, r)
    assert.doesNotMatch(src, /apiError/, r)
  }
  const guard = readFileSync('src/lib/legacy-guard.ts', 'utf8')
  assert.match(guard, /assertSameOrigin/)
  assert.match(guard, /requireWorkspaceContext/)
  assert.match(guard, /enforceRateLimit/)
  assert.match(guard, /private, no-store/)
})

test('M2: reset clears owner and knowledge; M4: main targets exist', () => {
  const judge = readFileSync('src/app/(frontend)/judge-demo/page.tsx', 'utf8')
  assert.match(judge, /function resetDemo\(\)/)
  assert.match(judge, /setOwnerName\(''\)/)
  assert.match(judge, /setK\(\{ \.\.\.EMPTY_KNOWLEDGE \}\)/)
  for (const f of ['Account.tsx', 'not-found.tsx', 'agent-ui.tsx', 'Workspace.tsx']) {
    assert.match(readFileSync(`src/app/(frontend)/${f}`, 'utf8'), /id="main"/, f)
  }
})

test('final sweep: clean agents only, no cutout asset references', () => {
  const files = ['Mascot.tsx', 'HeroTeam.tsx', 'Film.tsx', 'layout.tsx', 'Workspace.tsx', 'Home.tsx']
  for (const f of files) {
    const src = readFileSync(`src/app/(frontend)/${f}`, 'utf8')
    assert.doesNotMatch(src, /\/crew\/|\/agents\/|details\.webp|body\d\.webp|team-figma|[^-\w]team\.webp/, f)
  }
  assert.match(readFileSync('src/app/(frontend)/Mascot.tsx', 'utf8'), /agents-v2/)
})

test('landing hero: sticked group of separate blinking agents, group-hover wave', () => {
  const hero = readFileSync('src/app/(frontend)/HeroTeam.tsx', 'utf8')
  // Individual clean agents overlapping in sticked composition, not one photo, not a grid
  assert.match(hero, /agents-v2/)
  assert.doesNotMatch(hero, /team-original-sticked|crewMember/)
  for (const name of ['Echo', 'Kito', 'Tally', 'Pico', 'Moss', 'Aster']) assert.match(hero, new RegExp(name))
  assert.match(hero, /heroEyelid/)
  const css = readFileSync('src/app/(frontend)/styles.css', 'utf8')
  assert.match(css, /\.heroArtTeam/)
  assert.match(css, /@keyframes heroBlink/)
  assert.match(css, /@keyframes heroAgentWave/)
  assert.match(css, /@keyframes heroAgentBob/)
  assert.match(hero, /heroTeamChip/)
  assert.match(css, /data-active=.true./)
  assert.match(css, /prefers-reduced-motion:reduce/)
})

test('final sweep: legacy mutations retired, auth action pages exist', () => {
  for (const r of ['approve', 'reject', 'intent', 'pool/join', 'negotiate']) {
    assert.match(readFileSync(`src/app/api/${r}/route.ts`, 'utf8'), /LEGACY_RETIRED|410/, r)
  }
  for (const p of ['verify-email', 'reset-password', 'forgot-password', 'settings/team']) {
    assert.ok(readFileSync(`src/app/(frontend)/${p}/page.tsx`, 'utf8').length > 0, p)
  }
  assert.ok(readFileSync('src/app/api/auth/resend-verification/route.ts', 'utf8').includes('sendVerificationEmail'))
  assert.ok(readFileSync('src/app/api/agent/approvals/route.ts', 'utf8').includes('agentApprovals'))
})

test('final sweep: Hindi summary is Devanagari, button hierarchy intact', () => {
  const flow = readFileSync('src/lib/agent-flow.ts', 'utf8')
  assert.match(flow, /पहले प्रस्ताव का कुल/)
  assert.doesNotMatch(flow, /Pehle wale offer/)
  const css = readFileSync('src/app/(frontend)/styles.css', 'utf8')
  assert.doesNotMatch(css, /\.btn\{background:#c93412/)
  assert.match(css, /\.orange\{background:#c93412/)
})
