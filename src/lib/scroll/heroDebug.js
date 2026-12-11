/**
 * Dev-only hero debug helpers. Easy to delete.
 *
 * URL flags:
 *   ?nosnap=1     — disable soft-snap commits
 *   ?novideo=1    — skip hero video seeks / blob load
 *   ?heroDebug=1  — floating HUD (frame, progress, snap state, velocity)
 */

function readFlags() {
  if (typeof window === 'undefined') {
    return { nosnap: false, novideo: false, heroDebug: false }
  }
  try {
    const q = new URLSearchParams(window.location.search)
    return {
      nosnap: q.has('nosnap'),
      novideo: q.has('novideo'),
      heroDebug: q.get('heroDebug') === '1' || q.has('heroDebug'),
    }
  } catch {
    return { nosnap: false, novideo: false, heroDebug: false }
  }
}

const flags = readFlags()

export const heroDebugFlags = flags

/**
 * @param {{
 *   getProgress: () => number,
 *   getDesiredFrame: () => number,
 *   getShownFrame: () => number,
 *   getVideo: () => HTMLVideoElement | null,
 *   getSnapState: () => string,
 *   getLenis: () => { velocity?: number } | null,
 * }} sources
 * @returns {() => void} dispose
 */
export function mountHeroDebugHud(sources) {
  if (!import.meta.env.DEV || !flags.heroDebug) return () => {}

  const el = document.createElement('div')
  el.setAttribute('data-hero-debug', '')
  el.style.cssText = [
    'position:fixed',
    'left:8px',
    'bottom:8px',
    'z-index:99999',
    'font:11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace',
    'background:rgba(0,0,0,0.78)',
    'color:#b7ed37',
    'padding:8px 10px',
    'border-radius:6px',
    'pointer-events:none',
    'white-space:pre',
    'max-width:min(92vw,22rem)',
  ].join(';')
  document.body.appendChild(el)

  let raf = 0
  const tick = () => {
    const video = sources.getVideo()
    const lenis = sources.getLenis()
    const progress = sources.getProgress()
    const lines = [
      `progress  ${progress.toFixed(4)}`,
      `frame     want ${sources.getDesiredFrame()}  shown ${sources.getShownFrame()}`,
      `seeking   ${video?.seeking ? 'yes' : 'no'}  t=${(video?.currentTime ?? 0).toFixed(3)}`,
      `snap      ${sources.getSnapState()}`,
      `velocity  ${(lenis?.velocity ?? 0).toFixed(3)}`,
      `flags     nosnap=${flags.nosnap} novideo=${flags.novideo}`,
    ]
    el.textContent = lines.join('\n')
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(raf)
    el.remove()
  }
}
