import test from 'node:test'
import assert from 'node:assert/strict'
import { bridgeMatches, matchListings, SEEDED_LISTINGS, nextJobDelaySeconds, jobIdempotencyKey, type BridgeListing } from './bridge-matches'
import { EMPTY_KNOWLEDGE } from './judge-knowledge'

test('service owner gets seeded demand-side match with reasons, both views', () => {
  const k = { ...EMPTY_KNOWLEDGE, businessType: 'Service provider', products: 'AI Agents', customers: 'Small Business Owners', item: 'More Customers', location: 'Bhopal', language: 'en' }
  const m = bridgeMatches(k, 'Kartikey')
  assert.ok(m.length >= 1)
  assert.equal(m[0].seeded, true)
  assert.ok(m[0].score > 0 && m[0].reasons.length >= 2)
  assert.match(m[0].supplierView, /Kartikey/)
  assert.match(m[0].customerView, /Kartikey/)
  assert.doesNotMatch(JSON.stringify(m), /jar|pickle/i)
})

test('tailor demand matches seeded fabric supply inside ceiling; over-ceiling filtered', () => {
  const base = { ...EMPTY_KNOWLEDGE, businessType: 'Manufacturer', products: 'Stitched clothes', customers: 'Local families', item: 'cotton fabric', quantity: 500, location: 'Indore', language: 'hi' }
  const ok = bridgeMatches({ ...base, ceilingPaise: 12000 }, 'Meera')
  assert.ok(ok.some((x) => x.id === 'seed-fabric-supplier'))
  const tight = bridgeMatches({ ...base, ceilingPaise: 10000 }, 'Meera')
  assert.ok(!tight.some((x) => x.id === 'seed-fabric-supplier'))
})

test('unknown business gets no invented matches', () => {
  assert.deepEqual(bridgeMatches({ ...EMPTY_KNOWLEDGE }, 'Owner'), [])
})

const listing = (patch: Partial<BridgeListing>): BridgeListing => ({
  id: 'x', workspaceId: 'ws-x', side: 'demand', ownerName: 'Owner', title: 'Cotton fabric', category: 'Textiles',
  description: 'Needs cotton fabric', keywords: ['fabric', 'cotton'], quantity: 500, minQuantity: null,
  unit: 'metre', unitPaise: 12000, location: 'Indore', remote: false, language: 'hi', simulated: false, status: 'open', ...patch,
})

test('listing matcher symmetry and hard filters', () => {
  const need = listing({ id: 'need-1' })
  const offer = listing({ id: 'offer-1', workspaceId: 'ws-y', side: 'supply', ownerName: 'Supplier', title: 'Cotton fabric supply', quantity: 1000, minQuantity: 100, unitPaise: 11120 })
  const fromNeed = matchListings(need, [offer])
  const fromOffer = matchListings(offer, [need])
  assert.equal(fromNeed.length, 1)
  assert.equal(fromOffer.length, 1)
  assert.equal(fromNeed[0].needListingId, fromOffer[0].needListingId)
  assert.equal(fromNeed[0].offerListingId, fromOffer[0].offerListingId)
  assert.match(fromNeed[0].supplierView, /Supplier/)
  assert.match(fromNeed[0].customerView, /Owner/)
  assert.deepEqual(matchListings(need, [{ ...offer, workspaceId: 'ws-x' }]), [])
  assert.deepEqual(matchListings(need, [{ ...offer, unit: 'kg' }]), [])
  assert.deepEqual(matchListings(need, [{ ...offer, quantity: 100 }]), [])
  assert.deepEqual(matchListings(need, [{ ...offer, minQuantity: 600 }]), [])
  assert.deepEqual(matchListings(need, [{ ...offer, unitPaise: 13000 }]), [])
  assert.deepEqual(matchListings(need, [{ ...offer, location: 'Surat' }]), [])
  assert.deepEqual(matchListings(listing({ title: 'Mystery widgets', category: 'Unknown', description: 'Needs mystery widgets', keywords: ['widgets'] }), SEEDED_LISTINGS), [])
})

test('job idempotency key and bounded backoff', () => {
  assert.equal(jobIdempotencyKey('match_sweep', 'ws-1', 'need-1'), 'match_sweep:ws-1:need-1')
  assert.deepEqual([0, 1, 2, 3].map(nextJobDelaySeconds), [30, 120, 600, null])
})
