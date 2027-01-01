import type { Metadata } from 'next'
import Legal from '../Legal'

export const metadata: Metadata = {
  title: 'Terms · VyapaarSetu',
  description: 'Prototype terms: simulated suppliers and matches, approval before commitment, proposed pricing with no billing today.',
  alternates: { canonical: '/terms' },
}

export default function Terms() {
  return (
    <Legal
      title="Terms, plainly."
      intro="VyapaarSetu is an early prototype of a personal AI team for any business. These terms describe what it does and does not do today."
      sections={[
        [
          'Simulated today',
          'Suppliers, matches, pooling, quotes and purchase orders shown in the product are simulated and labelled. There are no live matches until real people join, and approvals record your decision only. No real order, payment or message is sent by the prototype.',
        ],
        [
          'You decide',
          'Agents research, draft, calculate and recommend. Only you can approve a commitment, a message or a payment, and you remain responsible for decisions you make for your business.',
        ],
        [
          'Proposed pricing',
          'Starter ₹0, Growth ₹299/month and Scale ₹999/month are proposed plans with no billing today. A 1.5–3% success fee would apply only on measurable value created, confirmed with you before any charge.',
        ],
        [
          'Fair use',
          'Do not misuse the prototype, attempt to access another workspace, or present simulated offers as real quotes.',
        ],
      ]}
    />
  )
}
