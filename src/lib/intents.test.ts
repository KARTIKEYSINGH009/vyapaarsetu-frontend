import assert from 'node:assert/strict'
import test from 'node:test'
import { EMPTY_KNOWLEDGE } from './judge-knowledge'
import { agentJobs, deriveIntents, memoryFacts } from './intents'

test('service business: supply and demand intents, no jars', () => {
  const k = { ...EMPTY_KNOWLEDGE, businessType: 'Service provider', products: 'AI Agents', customers: 'Small Business Owners', item: 'More Customers', location: 'Bhopal', focus: 'More bookings', aim: 'Sell more', business: 'AI agents' }
  const intents = deriveIntents(k)
  assert.equal(intents[0].side, 'supply')
  assert.doesNotMatch(JSON.stringify(intents), /jar/i)
  assert.equal(intents.find((i) => i.what === 'More Customers')?.status, 'needs_input')
})

test('marketplace regression: category supply, no quantity invented', () => {
  const k = { ...EMPTY_KNOWLEDGE, businessType: 'Marketplace', category: 'Packaging', feeModel: '2% take rate', customers: 'Converters', location: 'Bhopal', focus: 'Bring more buyers', aim: 'Sell more', business: 'Demand pooling' }
  assert.doesNotMatch(JSON.stringify(deriveIntents(k)), /jar|1000/i)
  assert.equal(agentJobs(k).find((j) => j.agent === 'Pooling')?.job, 'Forms the first buyer pool')
})

test('memory facts carry provenance, unknown stays unknown', () => {
  const facts = memoryFacts({ ...EMPTY_KNOWLEDGE, businessType: 'Seller', products: 'Sarees' }, 'Asha')
  assert.equal(facts.find((f) => f.key === 'offer')?.origin, 'you_told_us')
  assert.equal(facts.find((f) => f.key === 'margin')?.origin, 'not_told_yet')
})
