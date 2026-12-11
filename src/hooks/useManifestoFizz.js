import { useEffect } from 'react'
import { clearFizzBurst, spawnFizzBurst } from '../lib/fizzBurst'
import { getPrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * One-shot fizzy bubble burst on the orange manifesto panel.
 * CSS-transform only — no scroll/rAF coupling with mc-push scrub.
 */
export function useManifestoFizz(fizzRef) {
  useEffect(() => {
    const layer = fizzRef?.current
    if (!layer) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let played = false
    const fizzState = { clearTimer: 0, alive: true }
    let observer = null

    function clearBubbles() {
      clearFizzBurst(layer, fizzState)
    }

    function spawnBurst() {
      if (!fizzState.alive || reduceMotion.matches) return
      spawnFizzBurst(layer, {
        reduceMotion: reduceMotion.matches,
        state: fizzState,
      })
    }

    function onIntersect(entries) {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (played || reduceMotion.matches) return
          played = true
          spawnBurst()
          return
        }
        played = false
        clearBubbles()
      })
    }

    function bindObserver() {
      if (observer) {
        observer.disconnect()
        observer = null
      }
      if (reduceMotion.matches || getPrefersReducedMotion()) {
        clearBubbles()
        played = false
        return
      }
      const panel = layer.closest('.manifesto') || layer.parentElement
      if (!panel) return
      observer = new IntersectionObserver(onIntersect, {
        threshold: 0.25,
      })
      observer.observe(panel)
    }

    function onReduceChange() {
      clearBubbles()
      played = false
      bindObserver()
    }

    bindObserver()
    reduceMotion.addEventListener('change', onReduceChange)

    return () => {
      fizzState.alive = false
      reduceMotion.removeEventListener('change', onReduceChange)
      if (observer) observer.disconnect()
      clearBubbles()
    }
  }, [fizzRef])
}
