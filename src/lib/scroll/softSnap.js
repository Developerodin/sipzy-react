/**
 * Soft magnetic snap — intent-based retarget while Lenis is still gliding.
 *
 * State machine: IDLE → DRIVING → SETTLING → IDLE
 * Commit runs on decay / release-gap while the page is still moving; settle uses
 * scrollTo({ lerp }) so the glide continues from current velocity.
 *
 * Point format (registry entries):
 *   number | { y, activeMin?, activeMax? }
 * Bare numbers are always active. Object points are ignored when scrollY is
 * outside [activeMin, activeMax].
 *
 * Tail segment (last point → scrub end / activeMax): free scroll once projected
 * passes lastPoint + TAIL_FREE_FRACTION × segment; otherwise settle on lastPoint.
 */

import {
  COMMIT_FRACTION,
  DECAY_STREAK,
  DECAY_VS_MAX,
  DECAY_WINDOW,
  DRIVE_GROWTH,
  GESTURE_GAP_MS,
  PASS_FRACTION,
  RELEASE_GAP_MS,
  SCROLL_DEBOUNCE_MS,
  SNAP_LERP,
  TAIL_FREE_FRACTION,
  TOUCH_SCROLLEND_FALLBACK_MS,
  USER_INPUT_MAX_AGE_MS,
} from './heroConfig'
import { heroDebugFlags } from './heroDebug'

/** @typedef {'IDLE' | 'DRIVING' | 'SETTLING'} SoftSnapState */
/** @typedef {'drive' | 'decay'} InputPhase */
/** @typedef {{ y: number, activeMin?: number, activeMax?: number }} SnapPoint */

/** @type {SoftSnapState} */
let debugSnapState = 'IDLE'

/** Dev HUD helper — current soft-snap state machine value. */
export function getSoftSnapDebugState() {
  return debugSnapState
}

/**
 * Pure input-phase tracker. Feed wheel/touch deltaY + timestamps from Lenis
 * `virtualScroll`. Classifies each event as drive or decay.
 *
 * @returns {{
 *   feed: (deltaY: number, now?: number) => InputPhase,
 *   reset: () => void,
 *   getLastAbsDelta: () => number,
 * }}
 */
export function createInputPhaseTracker() {
  /** @type {number[]} */
  let absDeltas = []
  let prevAbs = 0
  let prevSigned = 0
  let lastAt = 0
  let nonIncreasing = 0

  function reset() {
    absDeltas = []
    prevAbs = 0
    prevSigned = 0
    lastAt = 0
    nonIncreasing = 0
  }

  /**
   * @param {number} deltaY
   * @param {number} [now]
   * @returns {InputPhase}
   */
  function feed(deltaY, now = performance.now()) {
    const abs = Math.abs(deltaY)
    const signed = Math.sign(deltaY) || prevSigned || 1
    const gap = lastAt ? now - lastAt : Infinity

    let phase = /** @type {InputPhase} */ ('drive')

    const newGesture = gap > GESTURE_GAP_MS
    const grew = prevAbs > 0 && abs > prevAbs * DRIVE_GROWTH
    const reversed = prevSigned !== 0 && signed !== 0 && signed !== prevSigned

    if (newGesture || grew || reversed || absDeltas.length === 0) {
      phase = 'drive'
      nonIncreasing = 0
      if (newGesture) absDeltas = []
    } else if (abs <= prevAbs + 1e-6) {
      nonIncreasing += 1
      const window = absDeltas.slice(-DECAY_WINDOW)
      const maxRecent = window.length
        ? Math.max(...window, abs)
        : abs
      if (
        nonIncreasing >= DECAY_STREAK &&
        abs < maxRecent * DECAY_VS_MAX
      ) {
        phase = 'decay'
      } else {
        phase = 'drive'
      }
    } else {
      nonIncreasing = 0
      phase = 'drive'
    }

    absDeltas.push(abs)
    if (absDeltas.length > DECAY_WINDOW + 2) {
      absDeltas = absDeltas.slice(-DECAY_WINDOW - 2)
    }
    prevAbs = abs
    prevSigned = signed
    lastAt = now
    return phase
  }

  return {
    feed,
    reset,
    getLastAbsDelta: () => prevAbs,
  }
}

/**
 * Pick snap Y from projected landing.
 *
 * @param {number} projectedY
 * @param {number} currentY
 * @param {number} direction  +1 down / -1 up
 * @param {number[]} points   sorted Y values
 * @param {number} [activeMax] scrub end — enables tail free-scroll
 * @returns {number | null}
 */
export function pickSnap(
  projectedY,
  currentY,
  direction,
  points,
  activeMax,
) {
  if (!points.length) return null
  const sorted = points.slice().sort((a, b) => a - b)
  const dir = direction >= 0 ? 1 : -1
  const first = sorted[0]
  const last = sorted[sorted.length - 1]

  // Tail segment (last point → scrub end): free scroll once projected passes
  // last + TAIL_FREE_FRACTION × segment; otherwise settle on lastPoint.
  if (Number.isFinite(activeMax) && activeMax > last && projectedY > last) {
    const segment = activeMax - last
    if (projectedY >= last + TAIL_FREE_FRACTION * segment) {
      return null
    }
    return last
  }

  if (sorted.length === 1) {
    return first
  }

  // Projected before first or after last (no activeMax / already handled): nearest.
  if (projectedY <= first) return first
  if (projectedY >= last) return last

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i]
    const b = sorted[i + 1]
    const span = b - a
    if (span <= 0) continue

    // Intentional fly-through past this segment → nearest to projected landing.
    if (dir > 0 && projectedY >= b + PASS_FRACTION * span) {
      continue
    }
    if (dir < 0 && projectedY <= a - PASS_FRACTION * span) {
      continue
    }

    if (projectedY >= a && projectedY <= b) {
      // Point 0 and every other notch use the same COMMIT_FRACTION rule.
      if (dir >= 0) {
        return projectedY >= a + COMMIT_FRACTION * span ? b : a
      }
      return projectedY <= b - COMMIT_FRACTION * span ? a : b
    }
  }

  return nearest(projectedY, sorted)
}

/**
 * @param {number} y
 * @param {number[]} points
 */
function nearest(y, points) {
  let best = points[0]
  let bestDist = Math.abs(best - y)
  for (let i = 1; i < points.length; i += 1) {
    const dist = Math.abs(points[i] - y)
    if (dist < bestDist) {
      best = points[i]
      bestDist = dist
    }
  }
  return best
}

/**
 * @param {number | SnapPoint} entry
 * @returns {SnapPoint | null}
 */
function normalizeEntry(entry) {
  if (typeof entry === 'number') {
    if (!Number.isFinite(entry)) return null
    return { y: entry }
  }
  if (entry && typeof entry === 'object' && Number.isFinite(entry.y)) {
    return {
      y: entry.y,
      activeMin: Number.isFinite(entry.activeMin) ? entry.activeMin : undefined,
      activeMax: Number.isFinite(entry.activeMax) ? entry.activeMax : undefined,
    }
  }
  return null
}

/**
 * @param {SnapPoint} point
 * @param {number} scrollY
 */
function isPointActive(point, scrollY) {
  if (point.activeMin != null && scrollY < point.activeMin) return false
  if (point.activeMax != null && scrollY > point.activeMax) return false
  return true
}

/**
 * @param {object} options
 * @param {() => import('lenis').default | null} options.getLenis
 * @param {() => boolean} options.isReducedMotion
 * @param {Map<string, () => Array<number | SnapPoint>>} options.registry
 * @param {() => void} [options.onSettleComplete]
 */
export function createSoftSnapController({
  getLenis,
  isReducedMotion,
  registry,
  onSettleComplete,
}) {
  /** @type {SoftSnapState} */
  let state = 'IDLE'
  debugSnapState = state

  function setState(next) {
    state = next
    debugSnapState = next
  }

  let settleId = 0
  let lastScrollY = 0
  let lastScrollAt = 0
  let lastUserInputAt = 0
  /** Last time Lenis virtualScroll saw wheel/touch (for non-wheel debounce gating). */
  let lastVirtualScrollAt = 0
  let travelDir = 1
  let destroyed = false
  let releaseTimer = 0
  let scrollDebounce = 0
  let touchFallbackTimer = 0
  let coarsePointer = false
  let unsubScroll = null

  const tracker = createInputPhaseTracker()

  /** @returns {SnapPoint[]} */
  function allPoints(scrollY) {
    const points = []
    for (const getPoints of registry.values()) {
      const list = getPoints()
      if (!Array.isArray(list)) continue
      for (const entry of list) {
        const point = normalizeEntry(entry)
        if (!point) continue
        if (!isPointActive(point, scrollY)) continue
        points.push(point)
      }
    }
    return points.sort((a, b) => a.y - b.y)
  }

  function clearReleaseTimer() {
    if (releaseTimer) {
      window.clearTimeout(releaseTimer)
      releaseTimer = 0
    }
  }

  function clearScrollDebounce() {
    if (scrollDebounce) {
      window.clearTimeout(scrollDebounce)
      scrollDebounce = 0
    }
  }

  function clearTouchFallback() {
    if (touchFallbackTimer) {
      window.clearTimeout(touchFallbackTimer)
      touchFallbackTimer = 0
    }
  }

  function armReleaseTimer() {
    clearReleaseTimer()
    releaseTimer = window.setTimeout(() => {
      releaseTimer = 0
      if (destroyed) return
      if (state === 'DRIVING' || state === 'IDLE') {
        commit()
      }
    }, RELEASE_GAP_MS)
  }

  /**
   * Cancel SETTLING without hard-stopping the glide — release ownership so
   * Lenis / user input can take over immediately.
   */
  function interruptSettle() {
    settleId += 1
    if (state === 'SETTLING') setState('IDLE')
  }

  function markProgrammatic() {
    // Suppress commit until a fresh user gesture; bump past the input window.
    lastUserInputAt = 0
    interruptSettle()
  }

  function recentUserInput() {
    return (
      lastUserInputAt > 0 &&
      performance.now() - lastUserInputAt <= USER_INPUT_MAX_AGE_MS
    )
  }

  function commit() {
    if (destroyed) return
    if (heroDebugFlags.nosnap) return
    if (isReducedMotion()) return
    if (!recentUserInput()) return

    const lenis = getLenis()
    if (!lenis) return
    if (!lenis.isScrolling && Math.abs(lenis.velocity ?? 0) < 0.01) return

    const projected = lenis.targetScroll
    const currentY = lenis.animatedScroll ?? lenis.scroll ?? window.scrollY
    const points = allPoints(currentY)
    if (!points.length) return

    const ys = points.map((p) => p.y)
    const activeMax = points.reduce((max, p) => {
      if (p.activeMax == null) return max
      return max == null ? p.activeMax : Math.max(max, p.activeMax)
    }, /** @type {number | null} */ (null))

    const dir =
      Math.sign(lenis.velocity) ||
      Math.sign(projected - currentY) ||
      travelDir

    const target = pickSnap(projected, currentY, dir, ys, activeMax ?? undefined)
    if (target == null) return
    if (Math.abs(target - currentY) < 1) return

    const id = ++settleId
    setState('SETTLING')

    lenis.scrollTo(target, {
      lerp: SNAP_LERP,
      userData: { softSnap: true },
      onComplete: () => {
        if (id !== settleId) return
        setState('IDLE')
        onSettleComplete?.()
      },
    })
  }

  /**
   * Lenis constructor `virtualScroll` hook.
   * While SETTLING: decay is swallowed (preventDefault + return false);
   * drive cancels settle and returns true.
   *
   * @param {{ deltaX: number, deltaY: number, event: WheelEvent | TouchEvent }} data
   * @returns {boolean}
   */
  function handleVirtualScroll(data) {
    if (destroyed || isReducedMotion()) return true
    if (document.documentElement.classList.contains('gated')) return true

    const now = performance.now()
    lastUserInputAt = now
    lastVirtualScrollAt = now
    const phase = tracker.feed(data.deltaY, now)
    if (Math.abs(data.deltaY) > 0.01) {
      travelDir = Math.sign(data.deltaY) || travelDir
    }

    if (state === 'SETTLING') {
      if (phase === 'decay') {
        if (data.event?.cancelable) data.event.preventDefault()
        return false
      }
      // drive cancels settle — Lenis takes over immediately
      interruptSettle()
      setState('DRIVING')
      armReleaseTimer()
      return true
    }

    setState('DRIVING')
    armReleaseTimer()

    if (phase === 'decay') {
      clearReleaseTimer()
      commit()
    }

    return true
  }

  function onLenisScroll(lenisInstance) {
    if (destroyed) return
    const scroll = lenisInstance.scroll
    const velocity = lenisInstance.velocity ?? 0
    lastScrollY = scroll
    lastScrollAt = performance.now()
    if (Math.abs(velocity) > 0.15) {
      travelDir = Math.sign(velocity) || travelDir
    }

    // Non-wheel scrolls (scrollbar, keyboard): debounce then commit.
    // Skip while we already own a soft-snap settle or just saw wheel/touch.
    if (state === 'SETTLING') return
    if (lenisInstance.userData?.softSnap) return
    if (lenisInstance.userData?.programmatic) return

    const now = performance.now()
    const fromWheelTouch = now - lastVirtualScrollAt < RELEASE_GAP_MS + 40

    if (coarsePointer) {
      clearTouchFallback()
      touchFallbackTimer = window.setTimeout(() => {
        touchFallbackTimer = 0
        if (destroyed || state === 'SETTLING') return
        lastUserInputAt = performance.now()
        commit()
      }, TOUCH_SCROLLEND_FALLBACK_MS)
      return
    }

    if (!fromWheelTouch) {
      lastUserInputAt = now
      clearScrollDebounce()
      scrollDebounce = window.setTimeout(() => {
        scrollDebounce = 0
        if (destroyed || state === 'SETTLING') return
        if (state === 'IDLE' || state === 'DRIVING') commit()
      }, SCROLL_DEBOUNCE_MS)
    }
  }

  function onScrollEnd() {
    if (destroyed || !coarsePointer) return
    clearTouchFallback()
    lastUserInputAt = performance.now()
    if (state !== 'SETTLING') commit()
  }

  function bindLenis(lenis) {
    if (unsubScroll) {
      unsubScroll()
      unsubScroll = null
    }
    if (!lenis) return

    const onScroll = (instance) => onLenisScroll(instance)
    lenis.on('scroll', onScroll)
    unsubScroll = () => lenis.off('scroll', onScroll)
  }

  function attach() {
    coarsePointer = window.matchMedia('(pointer: coarse)').matches
    window.addEventListener('scrollend', onScrollEnd, { passive: true })
    bindLenis(getLenis())
  }

  function detach() {
    destroyed = true
    clearReleaseTimer()
    clearScrollDebounce()
    clearTouchFallback()
    if (unsubScroll) unsubScroll()
    unsubScroll = null
    window.removeEventListener('scrollend', onScrollEnd)
  }

  return {
    attach,
    detach,
    bindLenis,
    interruptSettle,
    handleVirtualScroll,
    markProgrammatic,
    refresh: () => {
      if (recentUserInput()) commit()
    },
    get state() {
      return state
    },
    get lastScrollY() {
      return lastScrollY
    },
    get lastScrollAt() {
      return lastScrollAt
    },
  }
}
