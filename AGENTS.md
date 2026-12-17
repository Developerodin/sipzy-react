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

## GSAP agent skills (required for motion work)

Official GreenSock skills live in `.agents/skills/`. **Read the matching `SKILL.md` before editing or adding GSAP / scroll animation** — do not improvise ScrollTrigger/React cleanup patterns from memory.

| Skill | Path | Use when |
|-------|------|----------|
| `gsap-scrolltrigger` | `.agents/skills/gsap-scrolltrigger/SKILL.md` | Scrub, pin, triggers, refresh, Lenis ↔ ScrollTrigger coupling (hero, find, manifesto) |
| `gsap-react` | `.agents/skills/gsap-react/SKILL.md` | Hooks, refs, `gsap.context()` / `useGSAP`, effect cleanup in React |
| `gsap-core` | `.agents/skills/gsap-core/SKILL.md` | Tweens, easing, stagger, `gsap.matchMedia()` / reduced-motion |
| `gsap-timeline` | `.agents/skills/gsap-timeline/SKILL.md` | Sequencing / choreography (ticker, ritual, multi-step sections) |
| `gsap-performance` | `.agents/skills/gsap-performance/SKILL.md` | Jank, transforms vs layout, ScrollTrigger batching |
| `gsap-utils` | `.agents/skills/gsap-utils/SKILL.md` | `clamp` / `mapRange` / `snap` helpers (soft-snap, progress mapping) |
| `gsap-plugins` | `.agents/skills/gsap-plugins/SKILL.md` | Plugin registration; only if adding plugins beyond ScrollTrigger |

Sipzy-specific overrides (skills teach general GSAP; this repo wins on conflict):

- Smooth scroll is **Lenis**, not ScrollSmoother — keep the bridge in `ScrollContext` / soft-snap.
- Honor existing `prefers-reduced-motion` branches; prefer `matchMedia` patterns from `gsap-core` when adding new motion.
- Preserve class names and verify breakpoints listed under Constraints.

Install / restore: `npx skills add https://github.com/greensock/gsap-skills` (lockfile: `skills-lock.json`). Skipped: `gsap-frameworks` (Vue/Svelte only).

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
3. `FruitRange` — 8% / 16% flavour columns
4. `Ritual` — Chill / Pop / Sipzy serve guide
5. `FindYourSipzy` — 16% bottle orbit
6. `DuoCompare` — 8% vs 16% panels
7. `ManifestoContact` — sticky horizontal push → contact
8. `PourCard` — enquire form
9. `SiteFooter`

## Key directories

| Path | Role |
|------|------|
| `src/components/` | Section UI |
| `src/hooks/` | Hero scrub, find orbit, reveal, anchors, reduced motion |
| `src/context/ScrollContext.jsx` | Lenis + ScrollTrigger bridge (StrictMode-safe singleton clock) |
| `src/lib/scroll/softSnap.js` | Intent-based soft-snap (`IDLE`/`DRIVING`/`SETTLING`; `virtualScroll` hook) |
| `src/lib/scroll/heroConfig.js` | Hero stage/snap progress, `HERO_FPS`, Lenis + snap tunables |
| `src/lib/scroll/requestRefresh.js` | Debounced `ScrollTrigger.refresh` with settle/scroll deferral |
| `src/lib/scroll/heroDebug.js` | Dev-only `?nosnap` / `?novideo` / `?heroDebug=1` HUD |
| `src/data/` | `findBottles`, `fruitRange` |
| `public/assets/` | Media; reference as `/assets/...` in JSX and CSS |
| `.agents/skills/gsap-*` | Official GSAP skills — read before motion/scroll changes |
| `docs/SECTION-MAP.md` | Layout, breakpoints, scroll/hover behavior (source of truth) |
| `docs/ASSETS.md` | Asset inventory and path rules |

## Constraints for agents

- Preserve existing class names so `styles.css` keeps applying.
- Honor `prefers-reduced-motion` branches everywhere motion exists.
- Soft-snap / Lenis / ScrollTrigger coupling is load-bearing for hero, find, and manifesto→contact — change carefully and verify at **375 / 640 / 747 / 768 / 900 / 1280 / 1440**.
- Hero soft-snap notches and copy stages share `SNAP_POINTS` / `STAGE_BREAKS` = `0, 1/3, 2/3` in `heroConfig.js` (not `0 / 0.5 / 1`). Do not use ScrollTrigger built-in `snap` or ScrollSmoother.
- Raster photos and cutouts ship as **WebP** (keep alpha on bottles and the steel cap). Logos stay **SVG**. Video ships as **WebM** with an **MP4** fallback for the hero scrub film.
- Do not invent asset paths; check `docs/ASSETS.md` and `src/data/*`.
- Any new section preloads above-the-fold media (`<link rel="preload">` or `fetchpriority="high"`). Below-the-fold images use `loading="lazy"` and `decoding="async"`, with `width` and `height` set. Do not lazy-load the hero film or the header logos.
- Prefer small, focused changes over broad restyles.
