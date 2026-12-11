import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useScroll } from '../context/ScrollContext'
import { HERO_FPS, SNAP_POINTS, STAGE_BREAKS } from '../lib/scroll/heroConfig'
import { heroDebugFlags, mountHeroDebugHud } from '../lib/scroll/heroDebug'
import { requestRefresh } from '../lib/scroll/requestRefresh'
import { getSoftSnapDebugState } from '../lib/scroll/softSnap'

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
 * @param {number} progress
 * @param {number} duration
 * @returns {{ frame: number, time: number, frameCount: number }}
 */
function frameFromProgress(progress, duration) {
  const frameCount = Math.max(1, Math.round(duration * HERO_FPS))
  const frame = gsap.utils.clamp(
    0,
    frameCount - 1,
    Math.round(progress * (frameCount - 1)),
  )
  const time = (frame + 0.5) / HERO_FPS
  return { frame, time, frameCount }
}

/**
 * Hero video scrub via GSAP ScrollTrigger + quantized latest-wins seeks.
 */
export function useHeroScrub(sectionRef) {
  const { registerSnapPoints, lenisRef } = useScroll()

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
    let desiredFrame = 0
    let shownFrame = -1
    let activeStage = -1
    let lastProgressWritten = -1
    let lastProgress = 0
    let alive = true
    let assetsReady = false
    let loadGen = 0
    let scrubStart = 0
    let scrubEnd = 0
    /** @type {string | null} */
    let objectUrl = null
    /** @type {import('gsap/ScrollTrigger').ScrollTrigger | null} */
    let mainTrigger = null
    /** @type {import('gsap/ScrollTrigger').ScrollTrigger | null} */
    let headerTrigger = null

    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.disablePictureInPicture = true
    if ('disableRemotePlayback' in video) {
      video.disableRemotePlayback = true
    }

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

    function revokeObjectUrl() {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
        objectUrl = null
      }
    }

    function requestSeek() {
      if (!alive || reduceMotion.matches || !assetsReady) return
      if (heroDebugFlags.novideo) return
      if (video.readyState < 2 || video.seeking) return
      if (desiredFrame === shownFrame) return
      shownFrame = desiredFrame
      const time = (desiredFrame + 0.5) / HERO_FPS
      video.currentTime = Math.min(time, Math.max(0, duration - 0.001))
    }

    function setDesiredFromProgress(progress) {
      syncDuration()
      if (!assetsReady || reduceMotion.matches || heroDebugFlags.novideo) {
        desiredFrame = 0
        return
      }
      const { frame } = frameFromProgress(progress, duration)
      desiredFrame = frame
      requestSeek()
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
      lastProgress = progress
      applyPageChrome(progress)
      setDesiredFromProgress(progress)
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

    function waitForVideoReady() {
      return new Promise((resolve, reject) => {
        const timeoutMs = 20000
        let settled = false
        const timer = window.setTimeout(() => {
          cleanup()
          if (!settled) {
            settled = true
            reject(new Error('Video preload timed out'))
          }
        }, timeoutMs)

        function ready() {
          const durationOk =
            Number.isFinite(video.duration) && video.duration > 0
          if (video.readyState >= 2 && durationOk) {
            cleanup()
            if (!settled) {
              settled = true
              resolve(video)
            }
            return true
          }
          return false
        }

        function onProgress() {
          ready()
        }

        function onError() {
          cleanup()
          if (!settled) {
            settled = true
            reject(new Error('Video failed to load'))
          }
        }

        function cleanup() {
          window.clearTimeout(timer)
          video.removeEventListener('loadedmetadata', onProgress)
          video.removeEventListener('loadeddata', onProgress)
          video.removeEventListener('canplay', onProgress)
          video.removeEventListener('canplaythrough', onProgress)
          video.removeEventListener('error', onError)
        }

        video.addEventListener('loadedmetadata', onProgress)
        video.addEventListener('loadeddata', onProgress)
        video.addEventListener('canplay', onProgress)
        video.addEventListener('canplaythrough', onProgress)
        video.addEventListener('error', onError)
        if (ready()) return
      })
    }

    async function loadActiveVideo() {
      const gen = ++loadGen
      assetsReady = false
      hero.removeAttribute('data-assets-ready')
      video.pause()
      shownFrame = -1
      desiredFrame = 0

      if (reduceMotion.matches || heroDebugFlags.novideo) {
        assetsReady = true
        hero.setAttribute('data-assets-ready', '')
        paintFromProgress(0)
        if (!reduceMotion.matches) createTrigger()
        return
      }

      const src = activeSource()
      revokeObjectUrl()

      try {
        const response = await fetch(src)
        if (!response.ok) throw new Error(`fetch ${response.status}`)
        const blob = await response.blob()
        if (!alive || gen !== loadGen) return
        objectUrl = URL.createObjectURL(blob)
        video.src = objectUrl
        video.load()
        await waitForVideoReady()
      } catch {
        // Silently keep / fall back to normal src (source elements or direct).
        if (!alive || gen !== loadGen) return
        revokeObjectUrl()
        video.src = src
        video.load()
        try {
          await waitForVideoReady()
        } catch {
          if (!alive || gen !== loadGen) return
          assetsReady = false
          createTrigger()
          requestRefresh()
          return
        }
      }

      if (!alive || gen !== loadGen) return
      syncDuration()
      video.pause()
      // Seek frame 0 exactly once at setup.
      shownFrame = -1
      desiredFrame = 0
      requestSeek()
      assetsReady = true
      hero.setAttribute('data-assets-ready', '')
      createTrigger()
      requestRefresh()
      if (mainTrigger) paintFromProgress(mainTrigger.progress)
      else paintFromProgress(lastProgress)
    }

    const onSeeked = () => {
      requestSeek()
    }

    const unlockVideo = () => {
      video
        .play()
        .then(() => {
          video.pause()
          shownFrame = -1
          requestSeek()
        })
        .catch(() => {
          shownFrame = -1
          requestSeek()
        })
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
      requestRefresh()
    }

    const onVideoMeta = () => {
      syncDuration()
      requestRefresh()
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

    const disposeHud = mountHeroDebugHud({
      getProgress: () => lastProgress,
      getDesiredFrame: () => desiredFrame,
      getShownFrame: () => shownFrame,
      getVideo: () => video,
      getSnapState: () => getSoftSnapDebugState(),
      getLenis: () => lenisRef.current,
    })

    const ctx = gsap.context(() => {
      stages.forEach((el) => el.classList.remove('is-active'))
      paintFromProgress(0)
      loadActiveVideo()
    }, hero)

    video.addEventListener('seeked', onSeeked)
    video.addEventListener('loadedmetadata', onVideoMeta)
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
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('loadedmetadata', onVideoMeta)
      mobileQuery.removeEventListener('change', onBreakpointChange)
      reduceMotion.removeEventListener('change', onReducedChange)
      window.removeEventListener('pointerdown', unlockVideo)
      window.removeEventListener('touchstart', unlockVideo)
      revokeObjectUrl()
      hero.removeAttribute('data-assets-ready')
      disposeHud()
      ctx.revert()
      void scrubStart
    }
  }, [sectionRef, registerSnapPoints, lenisRef])
}
