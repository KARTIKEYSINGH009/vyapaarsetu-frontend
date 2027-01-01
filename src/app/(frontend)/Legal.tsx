import { Brand } from './Home'

export default function Legal({
  title,
  intro,
  sections,
}: {
  title: string
  intro: string
  sections: [string, string][]
}) {
  return (
    <main className="wrap py-10">
      <Brand />
      <article className="max-w-3xl py-16 space-y-8">
        <h1>{title}</h1>
        <p>{intro}</p>
        <p className="text-sm opacity-70">Last updated 2 January 2027.</p>
        {sections.map(([heading, copy]) => (
          <section key={heading} className="space-y-3">
            <h2 className="!text-3xl">{heading}</h2>
            <p>{copy}</p>
          </section>
        ))}
        <nav aria-label="Legal" className="flex flex-wrap gap-5 pt-8">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/contact">Contact</a>
          <a href="/">Home</a>
        </nav>
      </article>
    </main>
  )
}
