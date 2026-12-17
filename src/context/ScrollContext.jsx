import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getPrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { createSoftSnapController } from '../lib/scroll/softSnap'
import {
  configureRefreshGates,
  flushDeferredRefresh,
  requestRefresh,
} from '../lib/scroll/requestRefresh'
import {
  LENIS_LERP,
  LENIS_SMOOTH_WHEEL,
  LENIS_SYNC_TOUCH,
} from '../lib/scroll/heroConfig'

gsap.registerPlugin(ScrollTrigger)

const ScrollContext = createContext(null)

/** Module singletons — StrictMode remount must never leave two Lenis/tickers live. */
let sharedLenis = null
let sharedTicker = null
let scrollTriggerConfigured = false

function assertSingleClock(phase) {
  if (!import.meta.env.DEV) return
  const lenisCount = sharedLenis ? 1 : 0
  const tickerCount = sharedTicker ? 1 : 0
  if (lenisCount > 1 || tickerCount > 1) {
    console.error(
      `[ScrollContext] clock invariant broken (${phase}): lenis=${lenisCount} ticker=${tickerCount}`,
    )
  }
}

export function ScrollProvider({ children }) {
  const lenisRef = useRef(null)
  const scrollingDownRef = useRef(true)
  const pageScrollYRef = useRef(
    typeof window !== 'undefined' ? window.scrollY : 0,
  )
  const contactCoverRef = useRef(null)
  const snapRegistryRef = useRef(new Map())
  const softSnapRef = useRef(null)
  const sectionSnapTargetsRef = useRef(new Map())

  useEffect(() => {
    if (!scrollTriggerConfigured) {
      ScrollTrigger.config({ ignoreMobileResize: true })
      scrollTriggerConfigured = true
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let softSnap = null
    let proxyWired = false

    const trackScrollDirection = () => {
      const y = window.scrollY
      if (Math.abs(y - pageScrollYRef.current) >= 1) {
        scrollingDownRef.current = y > pageScrollYRef.current
        pageScrollYRef.current = y
      }
    }

    window.addEventListener('scroll', trackScrollDirection, { passive: true })

    softSnap = createSoftSnapController({
      getLenis: () => lenisRef.current,
      isReducedMotion: () => reduceMotion.matches,
      registry: snapRegistryRef.current,
      onSettleComplete: () => flushDeferredRefresh(),
    })
    softSnapRef.current = softSnap

    configureRefreshGates({
      getLenis: () => lenisRef.current,
      isSettling: () => softSnapRef.current?.state === 'SETTLING',
    })

    function wireScrollerProxy() {
      if (proxyWired) return
      proxyWired = true
      ScrollTrigger.scrollerProxy(document.body, {
        scrollTop(value) {
          const instance = lenisRef.current
          if (arguments.length) {
            if (instance) {
              instance.scrollTo(value, { immediate: true })
            } else {
              window.scrollTo(0, value)
            }
          }
          return instance ? instance.scroll : window.scrollY
        },
        getBoundingClientRect() {
          return {
            top: 0,
            left: 0,
            width: window.innerWidth,
            height: window.innerHeight,
          }
        },
      })
      ScrollTrigger.defaults({ scroller: document.body })
    }

    function destroyLenis() {
      if (sharedTicker) {
        gsap.ticker.remove(sharedTicker)
        sharedTicker = null
      }
      if (sharedLenis) {
        sharedLenis.destroy()
        sharedLenis = null
      }
      lenisRef.current = null
      softSnap?.bindLenis(null)
      assertSingleClock('destroyLenis')
    }

    function createLenis() {
      if (import.meta.env.DEV && (sharedLenis || sharedTicker)) {
        console.assert(
          false,
          '[ScrollContext] createLenis called while a Lenis/ticker is still live — destroying first',
        )
      }
      destroyLenis()
      if (reduceMotion.matches) {
        lenisRef.current = null
        requestRefresh()
        return
      }

      wireScrollerProxy()

      sharedLenis = new Lenis({
        autoRaf: false,
        lerp: LENIS_LERP,
        smoothWheel: LENIS_SMOOTH_WHEEL,
        syncTouch: LENIS_SYNC_TOUCH,
        virtualScroll: (data) => softSnap.handleVirtualScroll(data),
      })
      lenisRef.current = sharedLenis
      sharedLenis.on('scroll', ScrollTrigger.update)
      sharedLenis.on('scroll', () => {
        if (!sharedLenis?.isScrolling) flushDeferredRefresh()
      })

      sharedTicker = (time) => {
        sharedLenis?.raf(time * 1000)
      }
      gsap.ticker.add(sharedTicker)
      gsap.ticker.lagSmoothing(0)

      softSnap.bindLenis(sharedLenis)
      assertSingleClock('createLenis')
      requestRefresh()
    }

    function syncAgeGateLock() {
      const instance = lenisRef.current
      if (!instance) return
      if (document.documentElement.classList.contains('gated')) {
        instance.stop()
      } else {
        instance.start()
      }
    }

    createLenis()
    syncAgeGateLock()
    softSnap.attach()

    const gateObserver = new MutationObserver(syncAgeGateLock)
    gateObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    const onChange = () => {
      if (reduceMotion.matches) {
        destroyLenis()
        requestRefresh()
      } else if (!lenisRef.current) {
        createLenis()
      } else {
        lenisRef.current.start()
        requestRefresh()
      }
      syncAgeGateLock()
    }
    reduceMotion.addEventListener('change', onChange)

    const onFontsReady = () => requestRefresh()
    const onWindowLoad = () => requestRefresh()
    if (document.fonts?.ready) {
      document.fonts.ready.then(onFontsReady).catch(() => {})
    }
    window.addEventListener('load', onWindowLoad, { once: true })

    requestRefresh()

    return () => {
      gateObserver.disconnect()
      reduceMotion.removeEventListener('change', onChange)
      window.removeEventListener('scroll', trackScrollDirection)
      window.removeEventListener('load', onWindowLoad)
      softSnap.detach()
      softSnapRef.current = null
      destroyLenis()
      if (proxyWired) {
        ScrollTrigger.scrollerProxy(document.body, {})
        ScrollTrigger.defaults({ scroller: window })
        proxyWired = false
      }
      ScrollTrigger.getAll().forEach((t) => t.kill())
    }
  }, [])

  const registerSnapPoints = useCallback((id, getPoints) => {
    // Points are read lazily on settle — do not force-snap on mount/register.
    snapRegistryRef.current.set(id, getPoints)
    return () => {
      snapRegistryRef.current.delete(id)
    }
  }, [])

  /** Named scroll targets for deep links (e.g. section id → scroll Y). */
  const registerSectionSnapTarget = useCallback((id, getY) => {
    sectionSnapTargetsRef.current.set(id, getY)
    return () => {
      sectionSnapTargetsRef.current.delete(id)
    }
  }, [])

  const scrollTo = useCallback((target, options = {}) => {
    const { behavior = 'smooth', offset = 0 } = options
    const reduced = getPrefersReducedMotion()
    const lenis = lenisRef.current
    softSnapRef.current?.markProgrammatic?.()

    const programmatic = { programmatic: true }

    if (typeof target === 'number') {
      if (lenis && !reduced && behavior !== 'auto') {
        lenis.scrollTo(target + offset, {
          immediate: behavior === 'auto',
          userData: programmatic,
        })
      } else {
        window.scrollTo({
          top: target + offset,
          behavior: behavior === 'auto' || reduced ? 'auto' : 'smooth',
        })
      }
      return
    }

    if (typeof target === 'string') {
      const snapGetY = sectionSnapTargetsRef.current.get(
        target.startsWith('#') ? target.slice(1) : target,
      )
      if (snapGetY) {
        const y = snapGetY()
        if (Number.isFinite(y)) {
          if (lenis && !reduced && behavior !== 'auto') {
            lenis.scrollTo(y + offset, {
              immediate: false,
              userData: programmatic,
            })
          } else {
            window.scrollTo({
              top: y + offset,
              behavior: behavior === 'auto' || reduced ? 'auto' : 'smooth',
            })
          }
          return
        }
      }
    }

    const el =
      typeof target === 'string' ? document.querySelector(target) : target
    if (!el) return

    const elId = el.id
    if (elId) {
      const snapGetY = sectionSnapTargetsRef.current.get(elId)
      if (snapGetY) {
        const y = snapGetY()
        if (Number.isFinite(y)) {
          if (lenis && !reduced && behavior !== 'auto') {
            lenis.scrollTo(y + offset, {
              immediate: false,
              userData: programmatic,
            })
          } else {
            window.scrollTo({
              top: y + offset,
              behavior: behavior === 'auto' || reduced ? 'auto' : 'smooth',
            })
          }
          return
        }
      }
    }

    if (lenis && !reduced && behavior !== 'auto') {
      lenis.scrollTo(el, {
        offset,
        immediate: false,
        userData: programmatic,
      })
    } else {
      el.scrollIntoView({
        behavior: behavior === 'auto' || reduced ? 'auto' : 'smooth',
      })
    }
  }, [])

  const scrollToContactCover = useCallback(
    (behavior = 'smooth') => {
      if (contactCoverRef.current) {
        return contactCoverRef.current(behavior)
      }
      const contact = document.querySelector('#contact')
      if (!contact) return false
      scrollTo(contact, { behavior })
      return true
    },
    [scrollTo],
  )

  const registerContactCover = useCallback((fn) => {
    contactCoverRef.current = fn
    return () => {
      if (contactCoverRef.current === fn) contactCoverRef.current = null
    }
  }, [])

  const isScrollingDown = useCallback(() => scrollingDownRef.current, [])

  const interruptSoftSnap = useCallback(() => {
    softSnapRef.current?.interruptSettle?.()
  }, [])

  const value = useMemo(
    () => ({
      lenisRef,
      scrollTo,
      scrollToContactCover,
      registerContactCover,
      registerSnapPoints,
      registerSectionSnapTarget,
      interruptSoftSnap,
      isScrollingDown,
    }),
    [
      scrollTo,
      scrollToContactCover,
      registerContactCover,
      registerSnapPoints,
      registerSectionSnapTarget,
      interruptSoftSnap,
      isScrollingDown,
    ],
  )

  return (
    <ScrollContext.Provider value={value}>{children}</ScrollContext.Provider>
  )
}

export function useScroll() {
  const ctx = useContext(ScrollContext)
  if (!ctx) {
    throw new Error('useScroll must be used within ScrollProvider')
  }
  return ctx
}
