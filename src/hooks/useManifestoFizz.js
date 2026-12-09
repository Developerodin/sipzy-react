import { useEffect } from 'react'
import { getPrefersReducedMotion } from './usePrefersReducedMotion'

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
 * One-shot fizzy bubble burst on the orange manifesto panel.
 * CSS-transform only — no scroll/rAF coupling with mc-push scrub.
 */
export function useManifestoFizz(fizzRef) {
  useEffect(() => {
    const layer = fizzRef?.current
    if (!layer) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let played = false
    let clearTimer = 0
    let observer = null
    let alive = true

    function clearBubbles() {
      if (clearTimer) {
        window.clearTimeout(clearTimer)
        clearTimer = 0
      }
      layer.replaceChildren()
      layer.classList.remove('is-fizzing')
    }

    function spawnBurst() {
      if (!alive || reduceMotion.matches) return
      clearBubbles()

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

        // Independent per-bubble physics: size drives rise speed (bigger = slower)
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

      clearTimer = window.setTimeout(() => {
        clearTimer = 0
        if (!alive) return
        layer.replaceChildren()
        layer.classList.remove('is-fizzing')
      }, maxLifeMs + 80)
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
      alive = false
      reduceMotion.removeEventListener('change', onReduceChange)
      if (observer) observer.disconnect()
      clearBubbles()
    }
  }, [fizzRef])
}
