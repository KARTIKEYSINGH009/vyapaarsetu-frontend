import { Brand } from './Home'
import Theme from './Theme'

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
    <div id="top">
      <header>
        <Brand />
        <Theme />
        <a className="login" href="/">
          Back to home
        </a>
      </header>
      <main id="main" className="wrap legal">
        <small>VyapaarSetu</small>
        <h2>{title}</h2>
        <p>{intro}</p><p className="text-sm text-stone-500">Last updated 1 January 2027 · TEAM SON · Contact via the Contact page or public repository.</p>
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            <p>{body}</p>
          </section>
        ))}
      </main>
      <footer>
        <Brand />
        <nav className="footer-links" aria-label="Footer">
          <a href="/judge-demo">Personal setup</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/contact">Contact</a>
        </nav>
      </footer>
    </div>
  )
}
