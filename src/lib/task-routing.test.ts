import test from 'node:test'
import assert from 'node:assert/strict'
import { routeSpecialists, boundChatLog } from './task-routing'

test('routing serves any business, not only procurement', () => {
  assert.equal(routeSpecialists('Find customers for my AI agents service', 2)[0], 0)
  assert.equal(routeSpecialists('Draft a message to a boutique buyer', 2)[0], 1)
  assert.equal(routeSpecialists('Calculate my margin on sarees', 2)[0], 5)
  assert.equal(routeSpecialists('Check hidden fees in this quote', 2)[0], 4)
  assert.equal(routeSpecialists('Pool demand with other tailors', 2)[0], 3)
  assert.equal(routeSpecialists('Plan my next step for growth', 0)[0], 2)
})

test('requested task wins and link text never routes', () => {
  assert.deepEqual(routeSpecialists('Calculate savings including freight', 2), [5, 4])
  assert.deepEqual(routeSpecialists('https://example.org/quality', 2), [2])
  assert.deepEqual(routeSpecialists('hello there', 3), [3])
})

test('chat history is bounded and unknown keys dropped', () => {
  const turn = { q: 'hi', a: 'hello', i: 2, owner: 'other' }
  assert.deepEqual(boundChatLog([turn]), [{ q: 'hi', a: 'hello', i: 2 }])
  assert.equal(boundChatLog(Array(100).fill(turn)).length, 60)
  assert.deepEqual(boundChatLog([{ q: 'x', a: 'y', i: 9 }]), [])
  assert.deepEqual(boundChatLog('nope'), [])
})
