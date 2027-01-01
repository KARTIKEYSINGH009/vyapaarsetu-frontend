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
