import assert from 'node:assert/strict'
import test from 'node:test'
import { EMPTY_KNOWLEDGE, inferRole, missingEssentials, missingKnowledge, parseJudgeStory, seededQuotesFor } from './judge-knowledge'

test('arbitrary business story invents no defaults', () => {
  const k = parseJudgeStory('Demand-Pooling Marketplace for Packaging & Raw Materials (Transaction + SaaS)\nWho pays: Regional packaging converters, glass/PET jar distributors, and corrugated box suppliers.')
  assert.match(k.business, /Demand-Pooling Marketplace/)
  assert.equal(k.item, '')
  assert.equal(k.quantity, null)
  assert.equal(k.ceilingPaise, null)
  assert.deepEqual(missingKnowledge(k, 'Kartikey'), ['your role', 'your aim', 'location', 'team focus'])
})

test('clear story parses entered values', () => {
  const k = parseJudgeStory('I make pickles in Indore. I need 2,500 bottles under ₹22 each.')
  assert.equal(k.business, 'pickles in Indore')
  assert.equal(k.item, 'bottles')
  assert.equal(k.quantity, 2500)
  assert.equal(k.ceilingPaise, 2200)
})

test('canonical jars exact, seeded fabric exact, unseeded trade gets no invented quote', () => {
  assert.deepEqual(seededQuotesFor('glass jars', 1500).map((q) => [q.landedPaise, q.blocked]), [[1390, false], [1460, false], [1540, true]])
  assert.deepEqual(seededQuotesFor('cotton fabric', 12000).map((q) => q.landedPaise), [11120])
  assert.deepEqual(seededQuotesFor('cotton fabric', 10000), [])
  assert.deepEqual(seededQuotesFor('sarees', 80000), [])
  assert.deepEqual(seededQuotesFor('mystery widgets', 999999), [])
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

test('service provider needs no quantity or ceiling', () => {
  const k = { ...EMPTY_KNOWLEDGE, businessType: 'Service provider', aim: 'Sell more', business: 'I make AI Agents for small business', products: 'AI Agents', customers: 'Small Business Owners', location: 'Bhopal', item: 'More Customers', focus: 'More bookings' }
  assert.deepEqual(missingKnowledge(k, 'Sunita'), [])
  assert.deepEqual(missingEssentials(k), [])
})
test('marketplace needs category and fee, not jars', () => {
  const k = { ...EMPTY_KNOWLEDGE, businessType: 'Marketplace', aim: 'Sell more', business: 'Demand pooling', category: 'Packaging', feeModel: '2% take rate', customers: 'Converters and suppliers', location: 'Bhopal', focus: 'Bring more buyers' }
  assert.deepEqual(missingKnowledge(k, 'Kartikey'), [])
})
test('seller needs margin, manufacturer needs qty and ceiling', () => {
  const seller = { ...EMPTY_KNOWLEDGE, businessType: 'Seller', aim: 'Sell more', business: 'Saree shop', products: 'Sarees', customers: 'Local women', location: 'Indore', margin: '25%', focus: 'Better margins' }
  assert.deepEqual(missingKnowledge(seller, 'Asha'), [])
  assert.deepEqual(missingEssentials({ ...seller, margin: '' }), ['target margin'])
  const mfg = { ...EMPTY_KNOWLEDGE, businessType: 'Manufacturer', location: 'Indore', item: 'glass jars' }
  assert.deepEqual(missingEssentials(mfg), ['quantity', 'maximum price per unit'])
})

test('any business generalizes, unknown fields ask, nothing invented', () => {
  const cases: [string, string][] = [
    ['I make AI Agents for small business', 'Service provider'],
    ['Demand-Pooling Marketplace for Packaging', 'Marketplace'],
    ['I am a tailor, I stitch blouses', 'Service provider'],
    ['I run a kirana shop', 'Seller'],
    ['I sell sarees on WhatsApp', 'Seller'],
    ['I make pickles', ''],
    ['I run tuition classes for class 10', 'Service provider'],
    ['I repair phones and laptops', 'Service provider'],
    ['I am a creator, I make reels for brands', 'Service provider'],
  ]
  for (const [story, role] of cases) {
    const k = parseJudgeStory(story)
    assert.equal(inferRole(story), role, story)
    assert.equal(k.quantity, null, story)
    assert.equal(k.ceilingPaise, null, story)
    assert.doesNotMatch(JSON.stringify(k), /glass jars/, story)
  }
})
