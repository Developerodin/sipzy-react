const NARROW_MQ = '(max-width: 747px)'
const DESKTOP_COUNT = 27
const NARROW_COUNT = 12
const POP_DESKTOP = 3
const POP_NARROW = 2

function rand(min, max) {
  return min + Math.random() * (max - min)
}

function pickSideX() {
  // Left gutter ~4–14% or right ~86–96%
  return Math.random() < 0.5 ? rand(4, 14) : rand(86, 96)
}

function bubbleCount() {
  return window.matchMedia(NARROW_MQ).matches ? NARROW_COUNT : DESKTOP_COUNT
}

function popCount() {
  return window.matchMedia(NARROW_MQ).matches ? POP_NARROW : POP_DESKTOP
}

/**
 * Clear a fizz layer and cancel its scheduled cleanup.
 * @param {HTMLElement | null | undefined} layer
 * @param {{ clearTimer?: number }} [state]
 */
export function clearFizzBurst(layer, state = {}) {
  if (state.clearTimer) {
    window.clearTimeout(state.clearTimer)
    state.clearTimer = 0
  }
  if (!layer) return
  layer.replaceChildren()
  layer.classList.remove('is-fizzing')
  layer.style.removeProperty('--fizz-accent')
}

/**
 * Spawn a one-shot soda-fizz burst into `layer` (manifesto-bubble markup).
 * @param {HTMLElement} layer
 * @param {{ accent?: string, reduceMotion?: boolean, state?: { clearTimer?: number, alive?: boolean } }} [opts]
 * @returns {{ clearTimer: number }}
 */
export function spawnFizzBurst(layer, opts = {}) {
  const state = opts.state || {}
  if (!layer) return state
  if (opts.reduceMotion) return state

  clearFizzBurst(layer, state)

  if (opts.accent) {
    layer.style.setProperty('--fizz-accent', opts.accent)
  }

  const n = bubbleCount()
  const pops = new Set()
  const popN = Math.min(popCount(), n)
  while (pops.size < popN) {
    pops.add(Math.floor(Math.random() * n))
  }

  const frag = document.createDocumentFragment()
  let maxLifeMs = 0

  for (let i = 0; i < n; i += 1) {
    const el = document.createElement('span')
    el.className = 'manifesto-bubble'
    const willPop = pops.has(i)
    if (willPop) el.classList.add('is-pop')

    const size = rand(5, 24)
    const delay = rand(0, 1.35)
    const riseDur = willPop
      ? rand(1.1, 1.9)
      : rand(2.2, 3.6) + (size - 5) * 0.04
    const drift = rand(-28, 28)
    const wobbleAmp = rand(6, 16)
    const wobbleDur = rand(0.55, 1.4)
    const wobblePhase = rand(0, 1)
    const x = pickSideX()

    el.style.setProperty('--size', `${size.toFixed(1)}px`)
    el.style.setProperty('--x', `${x.toFixed(2)}%`)
    el.style.setProperty('--delay', `${delay.toFixed(3)}s`)
    el.style.setProperty('--rise-dur', `${riseDur.toFixed(3)}s`)
    el.style.setProperty('--drift', `${drift.toFixed(1)}px`)
    el.style.setProperty('--wobble', `${wobbleAmp.toFixed(1)}px`)
    el.style.setProperty('--wobble-dur', `${wobbleDur.toFixed(3)}s`)
    el.style.setProperty('--wobble-phase', `-${wobblePhase.toFixed(3)}s`)

    const orb = document.createElement('span')
    orb.className = 'manifesto-bubble__orb'
    el.appendChild(orb)

    maxLifeMs = Math.max(maxLifeMs, (delay + riseDur) * 1000)
    frag.appendChild(el)
  }

  layer.appendChild(frag)
  layer.classList.add('is-fizzing')

  state.clearTimer = window.setTimeout(() => {
    state.clearTimer = 0
    if (state.alive === false) return
    layer.replaceChildren()
    layer.classList.remove('is-fizzing')
  }, maxLifeMs + 80)

  return state
}
