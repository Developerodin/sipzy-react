import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const REFRESH_DEBOUNCE_S = 0.15

/** @type {gsap.core.Tween | null} */
let pending = null
/** @type {boolean} */
let deferred = false

/** @type {() => import('lenis').default | null} */
let getLenis = () => null
/** @type {() => boolean} */
let isSettling = () => false

/**
 * Wire deferral gates used while soft-snap is SETTLING or Lenis is mid-scroll.
 * @param {{ getLenis?: () => import('lenis').default | null, isSettling?: () => boolean }} gates
 */
export function configureRefreshGates(gates = {}) {
  if (gates.getLenis) getLenis = gates.getLenis
  if (gates.isSettling) isSettling = gates.isSettling
}

function canRefreshNow() {
  if (isSettling()) return false
  const lenis = getLenis()
  if (lenis?.isScrolling) return false
  return true
}

function flushRefresh() {
  pending = null
  if (!canRefreshNow()) {
    deferred = true
    return
  }
  deferred = false
  ScrollTrigger.refresh()
}

/**
 * Debounced ScrollTrigger.refresh (150ms trailing via gsap.delayedCall).
 * Defers while soft-snap is SETTLING or Lenis.isScrolling; call
 * `flushDeferredRefresh()` when idle if needed.
 */
export function requestRefresh() {
  if (pending) pending.kill()
  pending = gsap.delayedCall(REFRESH_DEBOUNCE_S, flushRefresh)
}

/**
 * If a refresh was deferred during settle/scroll, schedule it now that we may be idle.
 */
export function flushDeferredRefresh() {
  if (!deferred) return
  requestRefresh()
}
