# Sipzy Section Map (pixel-match source of truth)

Derived from root vanilla [`index.html`](../../index.html), [`styles.css`](../../styles.css), and [`app.js`](../../app.js). Use this when cloning into React under `sipzy-react/`. Keep class names and CSS rules; reimplement scroll/hover with **GSAP + Lenis** so motion feels identical.

Paths below use site-root form `assets/...`. In the React app serve them from `public/assets/` as `/assets/...`.

---

## Shared design system

### CSS tokens (`:root`)

| Token | Value |
|-------|--------|
| `--ink` | `#170617` |
| `--ink-soft` | `#32102f` |
| `--cream` | `#fff4e8` |
| `--paper` | `#fffaf4` |
| `--purple` | `#7f31f3` |
| `--jamun` | `#5d145f` |
| `--pink` | `#ff3e8b` |
| `--orange` | `#ff7a18` |
| `--acid` | `#b7ed37` |
| `--red` | `#ff404c` |
| `--line` | `rgba(23, 6, 23, 0.16)` |
| `--pad` | `clamp(1.25rem, 5vw, 5rem)` · **≤640px:** `1.15rem` |

### Typography

- Body: `"DM Sans", system-ui, sans-serif` (Google Fonts weights 400/500/600/700)
- Display: `"Fraunces", …` opsz 9..144, weights 600/700/900 (loaded in `index.html`)
- Body default color `--ink`, background `--cream`
- Selection: white on `--purple`

### Global layout rules

- `html` / `body`: `overflow-x: clip`, `max-width: 100%`
- `html { scroll-behavior: auto }` (Lenis owns smooth scrolling; avoid native smooth fights)
- `.section-pad`: horizontal pad via `--pad`, vertical section padding as defined per block
- Images: `max-width: 100%; display: block`

### Breakpoints (canonical)

| Query | Used for |
|-------|----------|
| `max-width: 640px` | Hero mobile video + copy; Find field; pad; product rail columns |
| `max-width: 747px` / `min-width: 748px` | Find Sipzy orbit layout (stack vs open grid with story) |
| `min-width: 768px` | Find head spacing |
| `max-width: 900px` / `min-width: 901px` | Header nav hide; duo/ritual stack; ritual card sticky stack; ritual stagger delays |
| `(hover: hover) and (pointer: fine)` | Find orbit pointer gravity (desktop-like only) |
| `prefers-reduced-motion: reduce` | Kill animations; simplify hero/find/duo/mc/ritual |

### Shared JS systems (`app.js`)

| System | Mechanism | React port note |
|--------|-----------|-----------------|
| `.reveal` | `IntersectionObserver` threshold `0.14`, rootMargin `0px 0px -5%` → add `.is-visible` once | GSAP ScrollTrigger `once: true` or keep IO |
| Header scroll | Transparent on hero; `.is-solid` black bar + white chrome after hero scrub ends | Sync with Lenis / window scroll |
| In-page anchors | `a[href^="#"]` → `preventDefault` + `scrollIntoView({ behavior: "smooth" })`; `#contact` uses `scrollToContactCover` | Lenis `scrollTo` |
| Scroll direction | Track `scrollingDown` for ritual title fall + pour-fill | Need Lenis scroll listener |
| `prefersReducedMotion()` | `matchMedia("(prefers-reduced-motion: reduce)")` | Gate all GSAP timelines |

### Reveal CSS

- `.reveal`: starts `opacity: 0` + slight `translateY`; `.reveal.is-visible` → `opacity: 1` (transition ~700–800ms)

---

## 0. Skip link

- `.skip-link` → `#main`
- Fixed top-left; off-screen until `:focus`

---

## 1. Header — `.site-header` `[data-header]`

### Purpose

Fixed chrome: wordmark, primary nav, “Say hello” pill.

### DOM

```
header.site-header[data-header]
  a.wordmark → img.wordmark-logo--white + img.wordmark-logo--black
  nav → #moods, #find, #range, #story, #ritual
  a.header-pill → #contact
```

### Layout / alignment

- `position: fixed; z-index: 50; width: 100%`
- Grid: `1fr auto 1fr`, centered nav, pill on right
- Padding: `1.1rem var(--pad)`; scrolled: `padding-block: 0.75rem`
- On hero scrub: transparent background; white chrome (`data-theme="dark"`)
- Past hero: `.is-solid` black bar + white chrome (logo, nav, pill)
- `.is-scrolled`: compact `padding-block` when past hero
- Logo height: `clamp(2.2rem, 4vw, 3rem)`

### ≤900px

- Grid → `1fr auto`; **nav hidden**
- Pill remains

### ≤640px

- Tighter header padding / pill font

### Behavior

- No per-section theme sampling
- Nav links: smooth scroll to sections (Lenis)
- Contact pill: special cover scroll (see Manifesto→Contact)

### GSAP/Lenis

- Drive `.is-solid` / `.is-scrolled` from scroll past hero scrub end
- Keep CSS transitions on color/background/padding

---

## 2. Hero scrub — `#top` `.hero-scroll`

### Purpose

Scroll-scrubbed ~12s bottle film with staged copy overlays; ticker nested after spacer. Ritual and intro are siblings in `App` (ritual early, intro late).

### DOM structure

```
section#top.hero-scroll
  .hero-sticky
    video.hero-video[data-scroll-video] (poster hero-poster)
      source mobile mp4 media (max-width: 640px)
      source web mp4
    .hero-shade
    .hero-progress > i[data-progress]
    .hero-copy
      .eyebrow
      .hero-stage[data-stage="0..2"]  (0 has h1; 2 has .round-link)
    .scroll-cue
  .hero-scrub-spacer[data-scrub-spacer]
  section.ticker.section-cover   (see §3)
```

### Layout

- Sticky viewport film; tall spacer drives scrub distance
- Progress from ScrollTrigger scrub (`self.progress`); end = sticky + spacer − `innerHeight`
- Video paused; quantized frame seeks locked to the same progress as copy stages
- Stages (3) at equal thirds — progress breaks `0 / ⅓ / ⅔` → stage index (class `.is-active`)
- Progress bar: `scaleX(progress)` on `[data-progress]` (transform only; write when Δ > 0.0005)
- Stage CSS transitions (design knobs): opacity `420ms ease`, transform `620ms` cubic-bezier(0.22, 0.75, 0.22, 1)
- Mobile source swap: `matchMedia("(max-width: 640px)")`

### ≤640px

- Spacer ~`230vh`; sticky `min-height: 34rem`
- Stages sit toward bottom; supporting `<p>` hidden
- Stronger bottom shade gradient
- Mobile mp4 preferred

### Reduced motion

- Hide video; sticky uses poster as CSS background (`assets/hero-poster.png`)
- Soft-snap and Lenis disabled

### Assets

- `/assets/video/sipzy-scroll-hero-web.mp4`
- `/assets/video/sipzy-scroll-hero-mobile.mp4`
- `/assets/hero-poster.png`

### JS entry (React)

- [`src/hooks/useHeroScrub.js`](../src/hooks/useHeroScrub.js) + [`src/lib/scroll/heroConfig.js`](../src/lib/scroll/heroConfig.js)
- Unlock on first pointer/touch: `play().then(pause)` then reset shown frame and re-seek

### Video pipeline

- Assumed `HERO_FPS = 24`; `frame = clamp(round(progress * (frameCount - 1)))`; seek time = `(frame + 0.5) / HERO_FPS`
- Latest-wins seek chain: `requestSeek()` from ScrollTrigger `onUpdate`; `seeked` retries for the newest desired frame (no rAF loop, no buffered-end cap)
- After load gate, fetch active variant as Blob → `URL.createObjectURL` (fallback to normal `src` on failure)
- Header `.is-solid` / `.is-scrolled` from a second ScrollTrigger starting at scrub end (not a window scroll listener)

### Soft-snap (intent-based)

- Registry notches at progress `0 / ⅓ / ⅔` (same as `STAGE_BREAKS` / `SNAP_POINTS`); inactive once past scrub end
- State machine: `IDLE → DRIVING → SETTLING → IDLE`
- Input phase tracker on Lenis `virtualScroll`: `drive` vs `decay` (momentum / release gap `RELEASE_GAP_MS`); commit while still moving via `lenis.scrollTo(target, { lerp: SNAP_LERP })` — no stop-then-go, no ScrollTrigger `snap`
- While SETTLING, decay events `preventDefault` + `return false` (Lenis 1.3.26 skips its own preventDefault on `false`); drive cancels settle
- `pickSnap`: `COMMIT_FRACTION` within a segment; `PASS_FRACTION` fly-through → nearest; tail (last point → scrub end) free-scroll after `TAIL_FREE_FRACTION`; point 0 uses the same rules (no epsilon)
- Programmatic `scrollTo` / contact cover tagged `userData.programmatic` — never snapped
- Touch (coarse): `scrollend` (or quiet fallback) then lerp glide — perfect no-pause touch glide needs CSS scroll-snap (out of scope)

### GSAP/Lenis

- Lenis driven by `gsap.ticker` (`autoRaf: false`, `lerp: 0.1`, `smoothWheel`, `syncTouch: false`); `ScrollTrigger.config({ ignoreMobileResize: true })`
- Debounced `requestRefresh()` (150ms) from video metadata, `document.fonts.ready`, `window` load — deferred while SETTLING / Lenis scrolling
- Dev flags: `?nosnap`, `?novideo`, `?heroDebug=1` ([`src/lib/scroll/heroDebug.js`](../src/lib/scroll/heroDebug.js))

---

## 3. Ticker — `.ticker.section-cover`

### Purpose

Infinite brand-line marquee sitting over/after hero scrub.

### Layout

- Full-bleed; acid (`--acid`) band with ink borders
- `.ticker-track` with two `.ticker-group` duplicates for seamless loop
- CSS keyframe animation on track (disabled under reduced motion)

### Copy phrases

`Sip. Chill. Repeat.` · `Fruit-forward moods.` · `Pop. Sip. Repeat.` · `Fruit with a Kick.` · `8% Easy. 16% Bold.` · `Pick your mood.` (✦ separators)

### GSAP/Lenis

- Can keep CSS marquee or GSAP infinite `xPercent`; feel must match continuous left scroll

---

## 3b. 8% moods — `#moods` `.eight-moods`

### Purpose

Full-viewport autoplay loop of **7 × 8% flavours** directly under the ticker. Reference-inspired split headline + bottle + floating fruit; Sipzy accents and copy from `fruitFlavours`.

### DOM

```
section#moods.eight-moods
  .eight-moods-slide[data-moods-slide="0|1"] ×2 (crossfade pair)
    .eight-moods-stage
      .eight-moods-index
      .eight-moods-title → left | bottle | right
      .eight-moods-fruit ×3
    .eight-moods-copy → .eight-moods-line (≤640) + .eight-moods-desc (>640)
  [data-moods-live] visually hidden
```

### Layout / copy

- Flat accent background per flavour; `data-tone="white|ink"` for type colour
- Flavour name split around bottle; faint `01`–`07` index
- Desktop: long `description` bottom-left; mobile ≤640: short `line` only, stacked title
- No Order button / snacks card; free scroll (no pin/lock)

### Behavior

- Section owns the accent `backgroundColor` (slides are transparent) so travel stays visible
- GSAP timeline: **4.5s** hold per flavour; ~0.75s diagonal travel (out → bottom-left, in ← top-right); first flavour falls from top
- After land: fruit + bottle `img` subtle float; title/copy sit still; index stays put and crossfades opacity only
- Desktop: larger bottle (~25%) tilted 10°; clean fruits 2×; blurry right fruit 2.2×; long names (`watermelon`, `cranberry`) offset left up / right down
- Mobile ≤640: same motion; bottle size unchanged, 5° tilt; fruits 1.5× (blurry slot hidden)
- IntersectionObserver play/pause when section leaves viewport
- `prefers-reduced-motion`: first flavour only, no loop/travel/float
- Header nav: `8% moods` → `#moods` (first item; still hidden ≤900px)

### Assets

- Bottle PNGs + fruit PNGs from `src/data/fruitFlavours.js` (`/assets/bottles/`, `/assets/fruits/`)

---

## 4. Intro / story — `#story` `.intro.section-cover`

### Purpose

Brand statement late in the page (after duo compare, before manifesto).

### DOM

```
.intro-orbit-wrap
  .intro-orbit (8% / 16% decorative spans; spins)
  .intro-orbit-cap (upright steel cap + hover shine)
.kicker.reveal
h2.display-copy.reveal
.intro-grid.reveal → two paragraphs
```

### Layout

- Cream section; purple accents on kicker/display
- `.intro-grid`: two columns on desktop → one column ≤900px
- `.intro-orbit-wrap`: absolute decorative ring; smaller/right-shifted ≤900px
- Cap stays upright and centered in the dashed inner ring; rings/pills spin around it

### Behavior

- Reveal-on-scroll only (no scrub)
- Cap hover/focus: one-shot left→right slanted shine sweep (disabled under reduced motion)

---

## 5. Find your Sipzy — `#find` `[data-find-sipzy]`

### Purpose

Interactive 16% bottle orbit (“flavour gravity”).

### DOM

```
.find-bg / .find-glass
.find-fizz[data-find-fizz]  → accent-tinted manifesto-style burst on bottle open/swap
.find-sipzy-inner
  .find-head.reveal → kicker + .find-sub + h2
  .find-stage[data-find-stage]
    .find-play[data-find-play]
      .find-field[data-find-field]
        .find-orbit-guide, .find-ripple[data-find-ripple]
        .find-orbit[data-find-orbit] → 5× button.find-orbit-item[data-bottle]
        .find-hint (“Tap a bottle”; left ≥748, bottom-center ≤747; hidden when selected)
        .find-detail[data-find-detail] → name (mobile) + ABV + size
      .find-story[data-find-story]
        .find-story-name (desktop/tablet ≥748 when open; shadow bounce)
        .find-story-line
      .find-controls → .find-nav prev/next
  ul.find-fallback[data-find-fallback]
```

### Bottles (orbit angles degrees)

| id | Name | Accent | PNG | angle |
|----|------|--------|-----|-------|
| jamun | Jamun Cask | `#6B2D8B` | 11-jamun-cask… | -90 |
| mango | Mango Mirage | `#E08A2E` | 12-mango-mirage… | -18 |
| orange | Orange Oak | `#F07828` | 10-orange-oak… | 54 |
| cranberry | Cranberry Cellar | `#9B1C3A` | 09-cranberry-cellar… | 126 |
| mojito | Mojito Heritage | `#A8C93A` | 08-mojito-heritage… | 198 |

### Layout

- Cream section, ink top border; soft pastel radial `.find-bg` + glass texture
- Header: kicker → “Five moods. One question.” → “Find your Sipzy”
- Reduced top padding on `.find-sipzy-inner` only (`padding-top` ~half of bottom)
- Field square-ish; orbit radius from field size (`--orbit`)
- Selected: bottle scales to ~1.95 desktop / ~1.72 mobile-like; ABV/size under field; story appears; fizz burst from section bottom (bottle accent tint)
- **≥748px + `.is-open`:** grid `field | story`, flavour name above story line (not under bottle), nav under field; hint left of orbit when idle
- **≤747px:** stacked field → story → nav; name stays under bottle; hint centered under orbit when idle; larger touch targets
- **≤640px:** slightly tighter field/detail type

### Behavior modes

| Mode | Condition | Behavior |
|------|-----------|----------|
| Physics orbit | fine pointer + width >747 + not reduced | Slow clockwise orbit (~55s/rev) + idle float; pointer gravity; **click** select; ripple + fizz; prev/next; swipe; dismiss via re-click / outside / Escape |
| Mobile-like | `≤747` OR coarse pointer | Same click select UI without pointer gravity; same slow clockwise orbit |
| Fallback list | reduced motion (and setupFallback) | Show `ul.find-fallback`; hide complex field as coded |
| Reduced | `prefers-reduced-motion` | Snap static layout (no orbit spin); no ripple/fizz/name-shadow; simplify detail transitions |

### JS entry

- `useFindOrbit`: `measure`, `updateIdlePhysics`, `selectBottle`, `tick`, etc. Click-only open (no hover open / leave-to-close). Fizz via shared `spawnFizzBurst` (`src/lib/fizzBurst.js`).

### GSAP/Lenis

- Keep rAF physics or rebuild with GSAP; selection must match scale, blur, opacity, accent ripple

---

## 6. Range — `#range` `.range-section`

### Purpose

8% / 16% product rail switcher.

### DOM

```
.section-head.reveal → title + .range-toggle [data-range="8"|"16"]
.range-meta.reveal → [data-range-intro] + [data-range-count]
.product-rail[data-product-rail]  (JS-filled .product-card)
```

### Data (`products` in `app.js`)

- Default active: **16% Bold**
- Images: `assets/products-webp/{8|16}/sipzy-….webp`
- 8%: 7 cards, “01—07”, intro easy-drift copy, size 275 ml
- 16%: 5 cards, “01—05”, intro after-dark copy, size 330 ml
- Section class `.is-bold` when 16%

### Layout

- Horizontal scroll rail; card min-heights; `--delay` stagger on `.is-in`
- Swap: `.is-swapping` opacity/transform transition ~320ms
- ≤640px: rail columns `min(84vw, 22rem)`; toggle full width

### Behavior

- `IntersectionObserver` threshold `0.12` → `.is-in` once
- Reduced: immediate `.is-in`, no swap motion

### GSAP/Lenis

- Staggered card enters via ScrollTrigger; toggle can be GSAP crossfade matching opacity/transform

---

## 7. Duo compare — `.duo` `[data-duo]`

### Purpose

Side-by-side 8% vs 16% strength statement.

### DOM

```
article.duo-panel--easy → copy + watermelon-wave 8% PNG
article.duo-panel--bold → copy + jamun-cask 16% PNG
```

### Layout

- 2-column grid → 1 column ≤900px (border moves top)
- Large % typography; bottle images absolute right, mid-height

### Behavior

- IO threshold `0.18` toggles `.is-visible` (enter/leave) → CSS clip/slide animations on panels/images
- Reduced: static, no clip animation

---

## 8. Ritual — `#ritual` `.ritual`

### Purpose

Three-step serve guide early in the page (after hero ticker, before From fruit to Sipzy).

### DOM

```
.ritual-head → kicker.reveal + h2.ritual-title
.ritual-grid → 3× .ritual-card.reveal (01 Chill / 02 Pop / 03 Sipzy)
```

### Layout

- Desktop 3-column cards
- ≤900px: single column; cards **sticky stacked** at `top: 4.75rem / 6rem / 7.25rem`
- ≥901px: reveal stagger delays 0 / 100ms / 200ms on cards 2–3

### Behavior

- Cards use shared `.reveal`
- Title: class `.is-droppable` when motion allowed; on intersect while scrolling down from below → `.is-falling` with `--ritual-fall` from `-getBoundingClientRect().top`; then `.is-settled`
- Reduced: title always settled, no fall

### JS entry

- Ritual title IIFE (~line 273+)

---

## 9. Manifesto → Contact — `.mc-push` `[data-mc-push]` + `#contact`

### Purpose

Sticky horizontal push: orange manifesto slides away; cream contact slides in.

### DOM

```
.mc-sticky > .mc-stage
  section.manifesto.mc-panel[data-mc-from]
  section#contact.contact.mc-panel[data-mc-to]
    .pour-fill em
.mc-spacer[data-mc-spacer]  (100vh)
```

### Scrub math

- `p = clamp01(-section.top / (stickyH + spacerH - innerHeight))`
- `from.transform = translate3d(p * 100%, 0, 0)`
- `to.transform = translate3d((p - 1) * 100%, 0, 0)`
- Pour fill: add `.is-filled` when `p >= 0.86` and scrolling down; clear if `p < 0.2`
- `scrollToContactCover`: scroll to `section.offsetTop + scrubDistance`

### Reduced motion

- Unstick panels; stack manifesto then contact; hide spacer; no transforms; pour-fill solid color

### Manifesto visual

- Orange bg; pink/purple ring decorations via `::before`/`::after`
- Huge Fraunces headline; ink `<em>`
- One-shot fizzy bubble burst on enter (`.manifesto-fizz` / `useManifestoFizz`): procedural translucent bubbles in left/right gutters (~3s rise, a few pop); slides away with `[data-mc-from]`; skipped under reduced motion

### Contact visual

- Cream; pour-fill gradient text effect when filled

---

## 10. Footer — `.site-footer`

### Purpose

Closing cream band: black wordmark, social placeholders, tagline, copyright, pink wave + steel cap. No language toggle.

### Layout

- Desktop (≥641): horizontal row — logo | socials | tagline | copyright with vertical dividers
- Mobile (≤640): centered stack — logo → tagline → socials → rule → copyright
- Black logo `sipzy-logo-black.svg` (no tint) linking to `#top`
- Socials: Instagram / YouTube / TikTok / X circular outline buttons → `#` (wire later); hover turns glyph `--purple`
- Tagline: Fraunces italic “Good mood.” (`--ink`) + “Sipzy mood.” (`#ffb0d6`)
- Copyright: “© 2026 Sipzy. All rights reserved.” (DM Sans)
- Bottom art: inline wave SVG (`#ffb0d6`) + `/assets/products-webp/16/steel cap.png` on the right

---

## Pixel-match checklist for React port

1. Preserve class names from this map so `styles.css` applies unchanged.
2. Wire Lenis → ScrollTrigger `scrollerProxy` / ticker update before porting scrub sections.
3. Port hero, find, mc-push as isolated hooks/components with identical math constants.
4. Keep all `prefers-reduced-motion` branches.
5. Fonts: load DM Sans + Fraunces in React `index.html` exactly as vanilla.
6. Theme color / meta description from vanilla head.
7. Verify at widths **375, 640, 747, 768, 900, 1280, 1440**.
