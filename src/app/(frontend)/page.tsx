import Home from "./Home"

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "VyapaarSetu",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: "https://vyapaarsetu-ai.vercel.app/",
    description:
      "A personal AI team for any business that connects supply and demand. Suppliers and matches are simulated and labelled today; no real orders or payments.",
    offers: [
      { "@type": "Offer", name: "Starter (proposed)", price: "0", priceCurrency: "INR" },
      { "@type": "Offer", name: "Growth (proposed, per month)", price: "299", priceCurrency: "INR" },
      { "@type": "Offer", name: "Scale (proposed, per month)", price: "999", priceCurrency: "INR" },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Is VyapaarSetu only for buying and jars?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No. It is a personal AI team for any business: services, shops, makers, traders, marketplaces and more. It connects any supply with any demand. The pickle and jars case is one labelled example.",
        },
      },
      {
        "@type": "Question",
        name: "Can I place a real order today?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Not yet. Demo suppliers and matches are simulated and labelled, pooling is illustrated with simulated demand, and there are no live matches until real people join. Approvals record your decision only.",
        },
      },
      {
        "@type": "Question",
        name: "Can the agents spend my money?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No. They can research, draft, calculate and recommend, but only you can approve a commitment, a message or a payment.",
        },
      },
      {
        "@type": "Question",
        name: "What does VyapaarSetu cost?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Proposed plans with no billing today: Starter ₹0, Growth ₹299/month, Scale ₹999/month, plus a 1.5-3% success fee only on measurable value created, confirmed before any charge.",
        },
      },
    ],
  },
]

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Home />
    </>
  )
}
