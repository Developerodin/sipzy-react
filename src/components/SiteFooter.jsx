const SOCIALS = [
  {
    label: 'Instagram',
    path: 'M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm5.75-.88a1.13 1.13 0 1 1 0 2.25 1.13 1.13 0 0 1 0-2.25Z',
  },
  {
    label: 'YouTube',
    path: 'M23.5 7.2a3.02 3.02 0 0 0-2.12-2.14C19.5 4.5 12 4.5 12 4.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 7.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 4.8 3.02 3.02 0 0 0 2.12 2.14C4.5 19.5 12 19.5 12 19.5s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-4.8ZM9.75 15.57V8.43L15.82 12l-6.07 3.57Z',
  },
  {
    label: 'TikTok',
    path: 'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2.02-2.75v-3.54a6.35 6.35 0 1 0 5.47 6.29V9.25a8.2 8.2 0 0 0 4.77 1.52V7.32a4.85 4.85 0 0 1-1-.63Z',
  },
  {
    label: 'X',
    path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  },
]

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <a className="footer-wordmark" href="#top" aria-label="Sipzy home">
          <img
            src="/assets/sipzy-logo-black.svg"
            alt=""
            width={1000}
            height={500}
            loading="lazy"
            decoding="async"
          />
        </a>

        <div className="footer-social" aria-label="Social media">
          {SOCIALS.map(({ label, path }) => (
            <a
              key={label}
              className="footer-social-link"
              href="#"
              aria-label={label}
              onClick={(event) => event.preventDefault()}
            >
              <svg
                className="footer-social-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path fill="currentColor" d={path} />
              </svg>
            </a>
          ))}
        </div>

        <p className="footer-tagline">
          <span className="footer-tagline-good">Good mood.</span>{' '}
          <span className="footer-tagline-sipzy">Sipzy mood.</span>
        </p>

        <hr className="footer-rule" />

        <p className="footer-copy">© 2026 Sipzy. All rights reserved.</p>
      </div>

      <div className="footer-art" aria-hidden="true">
        <svg
          className="footer-wave"
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fill="currentColor"
            d="M0 48c200 72 340 120 520 112 200-8 320-72 520-88 140-12 280 8 400 48v100H0V48Z"
          />
        </svg>
        <img
          className="footer-cap"
          src="/assets/steel-cap.webp"
          alt=""
          width={483}
          height={483}
          loading="lazy"
          decoding="async"
        />
      </div>
    </footer>
  )
}
