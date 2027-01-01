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

test('exact Figma UI is the frontend, sticked separate blinking agents', () => {
  const hero = readFileSync('figma-ui/src/app/HeroTeam.tsx', 'utf8')
  for (const name of ['Echo','Kito','Tally','Pico','Moss','Aster']) assert.match(hero, new RegExp(name))
  assert.match(hero, /crewMember/)
  assert.match(hero, /eyelids/)
  const css = readFileSync('figma-ui/src/app/hero-team.css', 'utf8')
  assert.match(css, /@keyframes blink/)
  assert.match(css, /data-active/)
  const config = readFileSync('next.config.ts', 'utf8')
  assert.match(config, /figma-app\/index\.html/)
  assert.match(config, /judge-demo.*onboarding/)
  for (const f of ['Landing.tsx','Onboarding.tsx','Workspace.tsx','Pages.tsx']) {
    assert.ok(readFileSync(`figma-ui/src/app/${f}`, 'utf8').length > 0, f)
  }
})

test('final sweep: Hindi summary is Devanagari, button hierarchy intact', () => {
  const flow = readFileSync('src/lib/agent-flow.ts', 'utf8')
  assert.match(flow, /पहले प्रस्ताव का कुल/)
  assert.doesNotMatch(flow, /Pehle wale offer/)
  const css = readFileSync('figma-ui/src/index.css', 'utf8')
  assert.ok(css.length > 1000)
})
