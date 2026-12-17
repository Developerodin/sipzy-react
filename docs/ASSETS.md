# Sipzy Assets Map

All UI media lives in [`public/assets/`](../public/assets/). Reference URLs as **`/assets/...`**.

Logos stay SVG. Raster photos and cutouts are WebP. The hero scrub film is WebM, with the original MP4 kept as a fallback.

---

## Path conventions

| Context | Path form |
|---------|-----------|
| React `src` / JSX `src=` | `/assets/...` |
| CSS `url()` inside `src/styles/styles.css` | `/assets/...` |

Do not invent paths. If a file is not listed here, it is not part of the page.

---

## 1. Logos

| File | Placement |
|------|-----------|
| `/assets/sipzy-logo-white.svg` | Header default (`.wordmark-logo--white`). Eager; not lazy-loaded. |
| `/assets/sipzy-logo-black.svg` | Header theme flip (`.wordmark-logo--black`); footer wordmark (`loading="lazy"`) |

Intrinsic size `1000×500`. CSS scales the displayed height.

---

## 2. Hero media

| File | Role |
|------|------|
| `/assets/hero-poster.webp` | Video poster; reduced-motion sticky background. Preloaded in `index.html`. |
| `/assets/video/sipzy-scroll-hero-web.webm` | Desktop/tablet scrub film (width **>640**) |
| `/assets/video/sipzy-scroll-hero-web.mp4` | Desktop fallback when WebM cannot play |
| `/assets/video/sipzy-scroll-hero-mobile.webm` | Mobile scrub film (width **≤640**) |
| `/assets/video/sipzy-scroll-hero-mobile.mp4` | Mobile fallback |

**Loading:** `preload="auto"`, `muted`, `playsinline`. `useHeroScrub` fetches the WebM (or MP4) as a blob, then seeks `currentTime`. WebM is encoded at 24 fps with a keyframe about once per second. `index.html` preloads the poster and the viewport’s WebM.

---

## 3. Bottle WebPs (1254×1254, alpha)

Directory: `/assets/bottles/`

| File | Name | Used in |
|------|------|---------|
| `07-watermelon-wave-8pct-275ml.webp` | Watermelon Wave | Duo easy panel |
| `08-mojito-heritage-16pct-330ml.webp` | Mojito Heritage | Find orbit |
| `09-cranberry-cellar-16pct-330ml.webp` | Cranberry Cellar | Find orbit |
| `10-orange-oak-16pct-330ml.webp` | Orange Oak | Find orbit |
| `11-jamun-cask-16pct-330ml.webp` | Jamun Cask | Find orbit + Duo bold panel |
| `12-mango-mirage-16pct-330ml.webp` | Mango Mirage | Find orbit |

Find and Duo images use `loading="lazy"` and `decoding="async"`.

---

## 4. Ritual and footer stills

| File | Size | Placement |
|------|------|-----------|
| `/assets/chill-it.webp` | 480×480 | Ritual card 01 |
| `/assets/pop-it.webp` | 480×480 | Ritual card 02 |
| `/assets/sipzy-it.webp` | 480×480 | Ritual card 03 |
| `/assets/steel-cap.webp` | 483×483 | Ritual desktop cap wheel; footer wave |

All four are below the fold: `loading="lazy"`, `decoding="async"`.

---

## 5. Section → asset matrix

| Section | Assets mounted |
|---------|----------------|
| Header | white + black logos |
| Hero | poster WebP + web/mobile WebM (MP4 fallback) |
| Ticker | none (text only) |
| Ritual | three step WebPs; `steel-cap.webp` on desktop |
| Find Sipzy | five 16% bottle WebPs |
| Duo | watermelon 8% WebP + jamun 16% WebP |
| Manifesto / Contact | none |
| Footer | black logo; inline wave SVG; `steel-cap.webp` |

---

## 6. Loading rules

1. New sections ship rasters as WebP and video as WebM, with an MP4 fallback for scrub or autoplay film. Logos stay SVG.
2. Preload above-the-fold media. The hero poster and the matching hero WebM are preloaded from `index.html`. Do not preload Find, Duo, Ritual, or footer images.
3. Below-the-fold images use `loading="lazy"`, `decoding="async"`, and explicit `width` / `height`.
4. Do not lazy-load the header logos or the hero film (`preload="auto"`; the scrub needs the whole file).
