import Legal from '../Legal'

export const metadata = { title: 'Privacy · VyapaarSetu' }

export default function Privacy() {
  return (
    <Legal
      title="Privacy"
      intro="VyapaarSetu saves the business information you choose to provide so your agent team can connect supply and demand and prepare work for your approval."
      sections={[
        ['What we save', 'Account details, business profile, listings, requests, matches, drafts, decisions, preferences and recent workspace chats. Passwords are stored only as secure hashes.'],
        ['What other businesses see', 'A real listing can be matched with another business. Before both sides approve an introduction, the other side sees only the trade, broad area, match score and reasons. Contact details are not shared automatically.'],
        ['Providers', 'Voice stays on your device first. Whisper, Obscura browser research, email and an AI provider run only when configured and, where the product asks, after your approval. WhatsApp drafts open wa.me for you to send from your own number.'],
        ['Simulated data', 'Seeded suppliers, customers, matches and example savings are labelled simulated. They are not real people, offers or completed transactions.'],
        ['Retention and deletion', 'Workspace records remain until you delete them or request account deletion through Contact. Security, audit and rate-limit records may be retained for a limited period to prevent abuse and investigate incidents.'],
        ['Your choices', 'You can export workspace data from Account, decline matches and drafts, and contact us to correct or delete personal information. Nothing is sent, spent or committed without your approval.'],
      ]}
    />
  )
}
