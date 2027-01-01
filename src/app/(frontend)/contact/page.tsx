import type { Metadata } from 'next'
import Legal from '../Legal'

export const metadata: Metadata = {
  title: 'Contact · VyapaarSetu',
  description: 'Contact the VyapaarSetu team through the public repository or start with personal setup.',
  alternates: { canonical: '/contact' },
}

export default function Contact() {
  return (
    <Legal
      title="Contact us."
      intro="VyapaarSetu is built by TEAM SON for GHCI 27: Dhyey Patel, Kartikey Singh and Khushi Purwar."
      sections={[
        [
          'Try it first',
          'Personal setup needs no account: tell VyapaarSetu about your business and meet your team. The guided example on the home page shows the labelled simulated flow.',
        ],
        [
          'Code and issues',
          'The public repository is github.com/KARTIKEYSINGH009/vyapaarsetu-backend. Please raise questions and bug reports there so the whole team can see them. There is no contact-form inbox yet, so we do not pretend a form message was sent.',
        ],
      ]}
    />
  )
}
