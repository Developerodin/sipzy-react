const NAV_LINKS = [
  { href: '#moods', label: '8% moods' },
  { href: '#find', label: 'Find yours' },
  { href: '#range', label: 'The range' },
  { href: '#story', label: 'Our mood' },
  { href: '#ritual', label: 'How to Sipzy' },
]

function NavAurora() {
  return (
    <span className="aurora" aria-hidden="true">
      <span className="aurora__item" />
      <span className="aurora__item" />
      <span className="aurora__item" />
      <span className="aurora__item" />
    </span>
  )
}

export default function SiteHeader() {
  return (
    <header className="site-header" data-header data-theme="dark">
      <a className="wordmark" href="#top" aria-label="Sipzy home">
        <img
          className="wordmark-logo wordmark-logo--white"
          src="/assets/sipzy-logo-white.svg"
          alt=""
        />
        <img
          className="wordmark-logo wordmark-logo--black"
          src="/assets/sipzy-logo-black.svg"
          alt=""
        />
      </a>
      <nav aria-label="Primary navigation">
        {NAV_LINKS.map(({ href, label }) => (
          <a key={href} href={href}>
            {label}
            <NavAurora />
          </a>
        ))}
      </nav>
      <a className="header-pill" href="#contact">
        Say hello <span aria-hidden="true">↗</span>
      </a>
    </header>
  )
}
