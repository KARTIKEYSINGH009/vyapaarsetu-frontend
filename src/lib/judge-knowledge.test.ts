import assert from 'node:assert/strict'
import test from 'node:test'
import { inferRole, missingKnowledge, parseJudgeStory, scaledQuotes } from './judge-knowledge'

test('arbitrary business story invents no defaults', () => {
  const k = parseJudgeStory('Demand-Pooling Marketplace for Packaging & Raw Materials (Transaction + SaaS)\nWho pays: Regional packaging converters, glass/PET jar distributors, and corrugated box suppliers.')
  assert.match(k.business, /Demand-Pooling Marketplace/)
  assert.equal(k.item, '')
  assert.equal(k.quantity, null)
  assert.equal(k.ceilingPaise, null)
  assert.deepEqual(missingKnowledge(k, 'Kartikey'), ['item needed', 'quantity', 'maximum price per unit', 'location', 'business type', 'aim'])
})

test('clear story parses entered values', () => {
  const k = parseJudgeStory('I make pickles in Indore. I need 2,500 bottles under ₹22 each.')
  assert.equal(k.business, 'pickles in Indore')
  assert.equal(k.item, 'bottles')
  assert.equal(k.quantity, 2500)
  assert.equal(k.ceilingPaise, 2200)
})

test('canonical example and scaled simulated quotes', () => {
  const quotes = [{ landedPaise: 1540, claimedLandedPaise: 1445 }, { landedPaise: 1460 }, { landedPaise: 1390 }]
  assert.deepEqual(scaledQuotes(quotes, 1500).map((q) => [q.landedPaise, q.blocked]), [[1540, true], [1460, false], [1390, false]])
  const scaled = scaledQuotes(quotes, 2200)
  assert.equal(scaled[0].blocked, true)
  assert.equal(scaled[2].landedPaise, 2039)
  assert.equal(scaled[2].blocked, false)
})

test('Kartikey marketplace regression: role inferred, no jars defaults', () => {
  const story = 'Demand-Pooling Marketplace for Packaging & Raw Materials (Transaction + SaaS). Who pays: Regional packaging converters and corrugated box suppliers.'
  const k = parseJudgeStory(story)
  assert.equal(inferRole(story), 'Marketplace')
  assert.equal(k.item, '')
  assert.equal(k.quantity, null)
  assert.equal(k.ceilingPaise, null)
  assert.doesNotMatch(JSON.stringify(k), /glass jars|1000|1500/)
})
