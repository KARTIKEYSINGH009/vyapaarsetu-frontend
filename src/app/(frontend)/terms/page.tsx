import Legal from '../Legal'

export const metadata = { title: 'Terms · VyapaarSetu' }

export default function Terms() {
  return (
    <Legal
      title="Terms"
      intro="VyapaarSetu is a personal AI agent team and Business Bridge for business owners. These terms describe the current product honestly, including what remains simulated or unconnected."
      sections={[
        ['Approval stays with you', 'Agents may research, match, calculate and draft. They do not send messages, spend money, accept credit or make binding commitments without your approval. Payments remain with you.'],
        ['Listings and matches', 'You are responsible for accurate business, product, price and contact information. A suggested match is not a verified counterparty, contract, quality guarantee or promise of payment. Verify identity, terms and delivery before committing.'],
        ['Simulated examples', 'Seeded listings, sample workspaces, example matches and example savings are simulations. Proposed pricing is not billing today, and no success fee is charged without measurable value confirmed before charge.'],
        ['Connected services', 'Obscura, Whisper, email and AI providers work only when configured. WhatsApp uses a draft and wa.me owner-send link unless a WhatsApp Business Platform number is connected later.'],
        ['Acceptable use', 'Do not submit unlawful, deceptive, infringing or harmful content, impersonate another business, scrape or attack the service, or use matches for spam. We may suspend abusive accounts.'],
        ['Availability', 'The service may change or be interrupted. Keep independent copies of critical business records and do not rely on VyapaarSetu as your only accounting, legal or tax system.'],
      ]}
    />
  )
}
