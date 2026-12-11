import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useScroll } from '../context/ScrollContext'
import { preloadVideo } from '../lib/preloadAssets'
import { SNAP_POINTS, STAGE_BREAKS } from '../lib/scroll/heroConfig'

gsap.registerPlugin(ScrollTrigger)

const VIDEO_SOURCES = {
  mobile: '/assets/video/sipzy-scroll-hero-mobile.mp4',
  desktop: '/assets/video/sipzy-scroll-hero-web.mp4',
}

const PROGRESS_EPS = 0.0005

/**
 * @param {number} progress
 * @returns {number}
 */
function stageFromProgress(progress) {
  let idx = 0
  for (let i = 0; i < STAGE_BREAKS.length; i += 1) {
    if (progress >= STAGE_BREAKS[i]) idx = i
  }
  return idx
}

/**
 * Hero video scrub via GSAP ScrollTrigger + Lenis soft-snap stage points.
 * Blocks scrub seeks until the active video source is ready (Phase 3).
 */
export function useHeroScrub(sectionRef) {
  const { registerSnapPoints } = useScroll()

  useEffect(() => {
    const hero = sectionRef.current
    if (!hero) return undefined

    const sticky = hero.querySelector('.hero-sticky')
    const spacer = hero.querySelector('[data-scrub-spacer]')
    const video = hero.querySelector('[data-scroll-video]')
    const progressBar = hero.querySelector('[data-progress]')
    const stages = [...hero.querySelectorAll('[data-stage]')]
    const header = document.querySelector('[data-header]')
    if (!sticky || !spacer || !video || !progressBar || !header) return undefined

    const mobileQuery = window.matchMedia('(max-width: 640px)')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    let duration = 12
    let targetTime = 0
    let activeStage = -1
    let lastProgressWritten = -1
    let alive = true
    let assetsReady = false
    let loadGen = 0
    /** Cached main ScrollTrigger start (px). */
    let scrubStart = 0
    /** Cached main ScrollTrigger end (px). */
    let scrubEnd = 0
    /** @type {import('gsap/ScrollTrigger').ScrollTrigger | null} */
    let mainTrigger = null
    /** @type {import('gsap/ScrollTrigger').ScrollTrigger | null} */
    let headerTrigger = null

    function activeSource() {
      return mobileQuery.matches ? VIDEO_SOURCES.mobile : VIDEO_SOURCES.desktop
    }

    function scrubDistance() {
      return Math.max(
        1,
        sticky.offsetHeight + spacer.offsetHeight - window.innerHeight,
      )
    }

    function progressToScrollY(progress) {
      return hero.offsetTop + progress * scrubDistance()
    }

    function scrubEndY() {
      return hero.offsetTop + scrubDistance()
    }

    function syncDuration() {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        duration = video.duration
      }
    }

    function setHeaderPastHero(past) {
      header.classList.toggle('is-solid', past)
      header.classList.toggle('is-scrolled', past)
      header.setAttribute('data-theme', 'dark')
    }

    function applyPageChrome(progress) {
      if (Math.abs(progress - lastProgressWritten) > PROGRESS_EPS) {
        progressBar.style.transform = `scaleX(${progress})`
        lastProgressWritten = progress
      }

      const nextStage = stageFromProgress(progress)
      if (nextStage !== activeStage) {
        if (activeStage >= 0) stages[activeStage]?.classList.remove('is-active')
        stages[nextStage]?.classList.add('is-active')
        activeStage = nextStage
      }
    }

    function paintFromProgress(progress) {
      if (!alive) return
      syncDuration()
      if (assetsReady && !reduceMotion.matches) {
        targetTime = progress * duration
      } else {
        targetTime = 0
      }
      applyPageChrome(progress)
      // Video seek pipeline lands in Phase 3; keep targetTime for that handoff.
      void targetTime
    }

    function killHeaderTrigger() {
      if (headerTrigger) {
        headerTrigger.kill()
        headerTrigger = null
      }
    }

    function killMainTrigger() {
      if (mainTrigger) {
        mainTrigger.kill()
        mainTrigger = null
      }
      killHeaderTrigger()
    }

    function createHeaderTrigger() {
      killHeaderTrigger()
      if (reduceMotion.matches) {
        setHeaderPastHero(window.scrollY > 1)
        return
      }

      headerTrigger = ScrollTrigger.create({
        start: () => scrubEnd,
        end: 'max',
        onEnter: () => setHeaderPastHero(true),
        onLeaveBack: () => setHeaderPastHero(false),
        onToggle: (self) => setHeaderPastHero(self.isActive),
        onRefresh: (self) => {
          setHeaderPastHero(self.scroll() >= self.start)
        },
      })
    }

    function createTrigger() {
      killMainTrigger()
      if (reduceMotion.matches) {
        paintFromProgress(0)
        setHeaderPastHero(window.scrollY > 1)
        return
      }

      mainTrigger = ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: () => `+=${scrubDistance()}`,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          paintFromProgress(self.progress)
        },
        onRefresh: (self) => {
          scrubStart = self.start
          scrubEnd = self.end
          paintFromProgress(self.progress)
          createHeaderTrigger()
        },
      })

      scrubStart = mainTrigger.start
      scrubEnd = mainTrigger.end
      createHeaderTrigger()
    }

    async function loadActiveVideo() {
      const gen = ++loadGen
      assetsReady = false
      hero.removeAttribute('data-assets-ready')
      video.pause()

      if (reduceMotion.matches) {
        assetsReady = true
        hero.setAttribute('data-assets-ready', '')
        paintFromProgress(0)
        return
      }

      const src = activeSource()
      try {
        await preloadVideo(video, { src })
        if (!alive || gen !== loadGen) return
        syncDuration()
        video.pause()
        if (video.readyState >= 2) video.currentTime = 0
        assetsReady = true
        hero.setAttribute('data-assets-ready', '')
        createTrigger()
        ScrollTrigger.refresh()
        if (mainTrigger) paintFromProgress(mainTrigger.progress)
      } catch {
        if (!alive || gen !== loadGen) return
        assetsReady = false
        createTrigger()
        ScrollTrigger.refresh()
      }
    }

    const unlockVideo = () => {
      video.play().then(() => video.pause()).catch(() => {})
    }

    const onBreakpointChange = () => {
      loadActiveVideo()
    }

    const onReducedChange = () => {
      if (reduceMotion.matches) {
        killMainTrigger()
        assetsReady = true
        hero.setAttribute('data-assets-ready', '')
        paintFromProgress(0)
      } else {
        loadActiveVideo()
      }
      ScrollTrigger.refresh()
    }

    const unregisterSnaps = registerSnapPoints('hero', () => {
      if (reduceMotion.matches) return []
      const activeMin = hero.offsetTop
      const activeMax = scrubEndY()
      return SNAP_POINTS.map((p) => ({
        y: progressToScrollY(p),
        activeMin,
        activeMax,
      }))
    })

    const ctx = gsap.context(() => {
      stages.forEach((el) => el.classList.remove('is-active'))
      paintFromProgress(0)
      loadActiveVideo()
    }, hero)

    mobileQuery.addEventListener('change', onBreakpointChange)
    reduceMotion.addEventListener('change', onReducedChange)
    window.addEventListener('pointerdown', unlockVideo, {
      once: true,
      passive: true,
    })
    window.addEventListener('touchstart', unlockVideo, {
      once: true,
      passive: true,
    })

    return () => {
      alive = false
      unregisterSnaps()
      killMainTrigger()
      mobileQuery.removeEventListener('change', onBreakpointChange)
      reduceMotion.removeEventListener('change', onReducedChange)
      window.removeEventListener('pointerdown', unlockVideo)
      window.removeEventListener('touchstart', unlockVideo)
      hero.removeAttribute('data-assets-ready')
      ctx.revert()
      void scrubStart
    }
  }, [sectionRef, registerSnapPoints])
}
