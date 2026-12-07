# AGENTS.md — Sipzy React

Agent brief for the Sipzy marketing site. Prefer this for orientation; deep specs live in `docs/`.

## What this is

Pixel port of the Sipzy brand marketing site (vanilla HTML/CSS/JS → React). Keep CSS class names and visual parity. Motion is driven by **GSAP ScrollTrigger** + **Lenis** smooth scroll.

Remote: `https://github.com/Developerodin/sipzy-react`

## Stack

- React 19 + Vite 8
- GSAP (`ScrollTrigger` registered in `ScrollProvider`)
- Lenis (disabled when `prefers-reduced-motion: reduce`)
- Styles: `src/styles/styles.css` (ported vanilla; class names preserved)
- Lint: `oxlint`

## Commands

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # → dist/
npm run preview
npm run lint
```

Deploy as Vite SPA; `vercel.json` rewrites all routes to `index.html`.

## Page order (`src/App.jsx`)

Wrapped in `ScrollProvider`:

1. `SkipLink` / `SiteHeader`
2. `HeroScroll` — scroll-scrubbed bottle film + ticker
3. `Ritual` — Chill / Pop / Sipzy serve guide
4. `FromFruitToSipzy` — locked fruit→bottle flavour loop (FTS)
5. `FindYourSipzy` — 16% bottle orbit
6. `RangeSection` — 8% / 16% product rail
7. `DuoCompare` — 8% vs 16% panels
8. `IntroStory` — brand statement
9. `ManifestoContact` — sticky horizontal push → contact
10. `SiteFooter`

## Key directories

| Path | Role |
|------|------|
| `src/components/` | Section UI |
| `src/hooks/` | Hero scrub, FTS, find orbit, reveal, anchors, reduced motion |
| `src/context/ScrollContext.jsx` | Lenis + ScrollTrigger bridge |
| `src/lib/scroll/softSnap.js` | Soft magnetic snap helpers |
| `src/data/` | `products`, `fruitFlavours`, `findBottles` |
| `public/assets/` | Media; reference as `/assets/...` in JSX and CSS |
| `docs/SECTION-MAP.md` | Layout, breakpoints, scroll/hover behavior (source of truth) |
| `docs/ASSETS.md` | Asset inventory and path rules |

## Constraints for agents

- Preserve existing class names so `styles.css` keeps applying.
- Honor `prefers-reduced-motion` branches everywhere motion exists.
- Soft-snap / Lenis / ScrollTrigger coupling is load-bearing for hero, FTS, find, and manifesto→contact — change carefully and verify at **375 / 640 / 747 / 768 / 900 / 1280 / 1440**.
- Range cards use **webp** under `/assets/products-webp/{8\|16}/`; FTS / Find / Duo use **PNG** cutouts under `/assets/bottles/`.
- Do not invent asset paths; check `docs/ASSETS.md` and `src/data/*`.
- Prefer small, focused changes over broad restyles.
