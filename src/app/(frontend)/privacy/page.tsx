import type { Metadata } from 'next'
import Legal from '../Legal'

export const metadata: Metadata = {
  title: 'Privacy · VyapaarSetu',
  description: 'What VyapaarSetu saves, what stays on your device, and what is simulated.',
  alternates: { canonical: '/privacy' },
}

export default function Privacy() {
  return (
    <Legal
      title="Privacy, plainly."
      intro="VyapaarSetu is a prototype. Suppliers, matches and pooling are simulated and labelled today, and no real orders or payments happen here."
      sections={[
        [
          'Personal setup saves nothing',
          'The no-account personal setup keeps your answers only on the current page so your team can greet you and work from your business knowledge. Reloading clears them, and they are not saved to our servers.',
        ],
        [
          'Voice stays on your device',
          'TinyASR voice recognition runs on your device after a one-time language pack download. Your audio is not uploaded for transcription.',
        ],
        [
          'Signed-in workspaces',
          'If you create an account, we save your workspace, business memory, requests, approvals, drafts and audit records in our database so your team can work across visits. Your identity, prices and business details are not shown to other founders.',
        ],
        [
          'What we do not do',
          'We do not sell your data. Agents never send messages, place orders or spend money without your approval. Email verification and reset messages do not send yet because no email provider is connected.',
        ],
        [
          'Your choices',
          'You can stop using the prototype at any time and request deletion of your signed-in workspace through the Contact page or public repository. We keep workspace records while your account exists so approvals and audit history remain provable. Your private price ceiling is never shown to the other side of a match. Only the offer or need you approve for sharing is shared.',
        ],
      ]}
    />
  )
}
