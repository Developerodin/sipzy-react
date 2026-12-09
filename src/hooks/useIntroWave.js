import { useEffect } from 'react'
import gsap from 'gsap'
import { getPrefersReducedMotion } from './usePrefersReducedMotion'

const PASS_DURATION = 1.25
const CANCEL_DURATION = 0.35
const GAP_OPEN = '0.55em'
const GAP_CLOSED = '0em'
const TOUCH_MOUSE_GUARD_MS = 700

/** Overlapping ocean layers — different amp / frequency / phase / opacity. */
const WAVE_LAYERS = [
  { amp: 1.25, thick: 1.2, wl: 1.0, phase: -0.4, opacity: 0.78, y: 0.06 },
  { amp: 0.75, thick: 1.5, wl: 1.45, phase: 1.7, opacity: 0.4, y: 0.2 },
  { amp: 1.55, thick: 0.85, wl: 0.72, phase: 2.6, opacity: 0.48, y: -0.04 },
  { amp: 0.6, thick: 1.7, wl: 1.7, phase: 0.9, opacity: 0.34, y: 0.28 },
  { amp: 1.05, thick: 1.0, wl: 0.92, phase: -1.8, opacity: 0.58, y: 0.1 },
]

function orange(opacity) {
  return `rgba(255, 122, 24, ${opacity})`
}

/**
 * One filled ocean band: irregular crest heights, fat/thin body.
 * Top and bottom both undulate, but peaks are not the same height.
 */
function buildOceanLayerPath(width, baseAmp, baseThick, wavelength, phase0, yBias) {
  const maxAmp = baseAmp * 1.55
  const maxThick = baseThick * 1.9
  const height = maxThick + maxAmp * 2 + Math.abs(yBias) + 4
  const mid = height / 2 + yBias
  const steps = Math.max(80, Math.ceil(width / 1.15))
  const top = []
  const bottom = []

  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * width
    const phase = (x / wavelength) * Math.PI * 2 + phase0

    const envelope =
      0.45 +
      0.35 * Math.sin(phase * 0.33 + phase0 * 0.7) +
      0.2 * Math.sin(phase * 0.17 - 0.5)
    const chop =
      Math.sin(phase) * 0.78 +
      Math.sin(phase * 1.65 + 0.4) * 0.18 +
      Math.sin(phase * 2.4 - 1.1) * 0.08
    const wave = chop * Math.max(0.25, envelope)

    const thickEnv =
      0.35 +
      0.4 * Math.pow(Math.max(0, wave), 1.2) +
      0.25 * (0.5 + 0.5 * Math.sin(phase * 0.55 + 1.2))
    const localT = baseThick * (0.35 + 1.35 * thickEnv)

    const center = mid - baseAmp * wave
    top.push([x, center - localT * 0.58])
    bottom.push([x, center + localT * 0.42])
  }

  let d = `M${top[0][0]} ${top[0][1]}`
  for (let i = 1; i < top.length; i += 1) {
    d += `L${top[i][0]} ${top[i][1]}`
  }
  for (let i = bottom.length - 1; i >= 0; i -= 1) {
    d += `L${bottom[i][0]} ${bottom[i][1]}`
  }
  d += 'Z'

  return { d, height }
}

function edgeEnvelope(localX, ribbonWidth) {
  if (localX < 0 || localX > ribbonWidth) return 0
  const edge = Math.max(ribbonWidth * 0.08, 8)
  if (localX < edge) return localX / edge
  if (localX > ribbonWidth - edge) return (ribbonWidth - localX) / edge
  return 1
}

/**
 * Layered orange ocean ribbon under the intro headline line,
 * with letters bobbing in sync. Hover (mouse) / tap (touch).
 */
export function useIntroWave(rootRef) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || getPrefersReducedMotion()) return undefined

    const svg = root.querySelector('.intro-wave__svg')
    const chars = [...root.querySelectorAll('.intro-wave__char')]
    if (!svg || !chars.length) return undefined

    const state = { progress: 0 }
    let layout = null
    let passTween = null
    let gapTween = null
    let playedThisHover = false
    let ignoreMouseUntil = 0
    let measureRaf = 0

    function killTween() {
      if (passTween) {
        passTween.kill()
        passTween = null
      }
    }

    function killGap() {
      if (gapTween) {
        gapTween.kill()
        gapTween = null
      }
    }

    function setWaveVisible(visible) {
      svg.style.opacity = visible ? '1' : '0'
      svg.style.visibility = visible ? 'visible' : 'hidden'
    }

    function closeGap(duration = 0.35) {
      killGap()
      gapTween = gsap.to(root, {
        paddingBottom: GAP_CLOSED,
        duration,
        ease: 'power2.inOut',
        onComplete: () => {
          gapTween = null
          measure()
        },
      })
    }

    function sampleLetterWave(localX, wavelength) {
      const p1 = (localX / wavelength) * Math.PI * 2 - 0.4
      const p2 = (localX / (wavelength * 1.45)) * Math.PI * 2 + 1.7
      const e1 = 0.45 + 0.35 * Math.sin(p1 * 0.33)
      const e2 = 0.45 + 0.35 * Math.sin(p2 * 0.33)
      const w1 = (Math.sin(p1) * 0.78 + Math.sin(p1 * 1.65) * 0.22) * e1
      const w2 = (Math.sin(p2) * 0.78 + Math.sin(p2 * 1.65) * 0.22) * e2
      return w1 * 0.65 + w2 * 0.35
    }

    function applyProgress(progress) {
      if (!layout) return

      // Hard hide at rest so lag / clip never leaves an orange ghost.
      const atRest = progress <= 0.001 || progress >= 0.999
      setWaveVisible(!atRest)
      if (atRest) {
        layout.lines.forEach((line) => {
          line.pathEls.forEach((pathEl) => {
            gsap.set(pathEl, {
              attr: {
                transform: `translate(${-line.ribbonWidth - 8} ${line.ribbonY})`,
              },
            })
          })
          line.chars.forEach(({ el }) => {
            el.style.transform = ''
          })
        })
        return
      }

      // Soft lag only while mid-pass (fade lag near ends so nothing peeks).
      const lagScale = Math.sin(progress * Math.PI)

      layout.lines.forEach((line) => {
        const travel = line.width + line.ribbonWidth
        const x = line.left - line.ribbonWidth + travel * progress

        line.pathEls.forEach((pathEl, i) => {
          const lag =
            (i / Math.max(1, line.pathEls.length - 1) - 0.5) * 0.03 * lagScale
          const layerProgress = Math.min(1, Math.max(0, progress + lag))
          const layerX = line.left - line.ribbonWidth + travel * layerProgress
          gsap.set(pathEl, {
            attr: { transform: `translate(${layerX} ${line.ribbonY})` },
          })
        })

        line.chars.forEach(({ el, centerX }) => {
          const localX = centerX - x
          const env = edgeEnvelope(localX, line.ribbonWidth)
          if (env <= 0) {
            el.style.transform = ''
            return
          }
          const wave = sampleLetterWave(localX, line.wavelength)
          el.style.transform = `translate3d(0, ${-line.amplitude * wave * env}px, 0)`
        })
      })
    }

    function rebuildSvg() {
      while (svg.firstChild) svg.removeChild(svg.firstChild)

      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs')

      const gradient = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'linearGradient',
      )
      gradient.setAttribute('id', 'intro-wave-orange')
      gradient.setAttribute('x1', '0%')
      gradient.setAttribute('y1', '0%')
      gradient.setAttribute('x2', '100%')
      gradient.setAttribute('y2', '0%')
      ;[
        ['0%', '#ffb056'],
        ['45%', '#ff7a18'],
        ['100%', '#e8680f'],
      ].forEach(([offset, color]) => {
        const stop = document.createElementNS('http://www.w3.org/2000/svg', 'stop')
        stop.setAttribute('offset', offset)
        stop.setAttribute('stop-color', color)
        gradient.appendChild(stop)
      })
      defs.appendChild(gradient)
      svg.appendChild(defs)

      svg.setAttribute('viewBox', `0 0 ${layout.rootWidth} ${layout.rootHeight}`)
      svg.setAttribute('width', String(layout.rootWidth))
      svg.setAttribute('height', String(layout.rootHeight))

      layout.lines.forEach((line, index) => {
        const clipId = `intro-wave-clip-${index}`
        const clipPath = document.createElementNS(
          'http://www.w3.org/2000/svg',
          'clipPath',
        )
        clipPath.setAttribute('id', clipId)
        const clipRect = document.createElementNS(
          'http://www.w3.org/2000/svg',
          'rect',
        )
        clipRect.setAttribute('x', String(line.left))
        clipRect.setAttribute('y', String(line.clipTop))
        clipRect.setAttribute('width', String(line.width))
        clipRect.setAttribute('height', String(line.clipHeight))
        clipPath.appendChild(clipRect)
        defs.appendChild(clipPath)

        const group = document.createElementNS('http://www.w3.org/2000/svg', 'g')
        group.setAttribute('clip-path', `url(#${clipId})`)
        group.setAttribute('class', 'intro-wave__layer-group')

        line.pathEls = []
        line.layerPaths.forEach((layer, layerIndex) => {
          const path = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'path',
          )
          path.setAttribute('d', layer.d)
          if (layerIndex === 0) {
            path.setAttribute('fill', 'url(#intro-wave-orange)')
            path.setAttribute('fill-opacity', String(layer.opacity))
          } else {
            path.setAttribute('fill', orange(layer.opacity))
          }
          path.setAttribute(
            'transform',
            `translate(${-line.ribbonWidth - 8} ${line.ribbonY})`,
          )
          group.appendChild(path)
          line.pathEls.push(path)
        })

        svg.appendChild(group)
      })

      setWaveVisible(state.progress > 0.001 && state.progress < 0.999)
    }

    function measure() {
      const rootRect = root.getBoundingClientRect()
      const fontSize = parseFloat(getComputedStyle(root).fontSize) || 16
      const letterAmplitude = fontSize * 0.07
      // Bigger mass while the wave is on screen.
      const unitAmp = fontSize * 0.26
      const unitThick = Math.max(fontSize * 0.22, 7)

      const linesMap = new Map()
      chars.forEach((el) => {
        const rect = el.getBoundingClientRect()
        const topKey = Math.round(rect.top - rootRect.top)
        let line = linesMap.get(topKey)
        if (!line) {
          line = {
            top: topKey,
            bottom: rect.bottom - rootRect.top,
            left: Infinity,
            right: -Infinity,
            chars: [],
          }
          linesMap.set(topKey, line)
        }
        line.bottom = Math.max(line.bottom, rect.bottom - rootRect.top)
        line.left = Math.min(line.left, rect.left - rootRect.left)
        line.right = Math.max(line.right, rect.right - rootRect.left)
        line.chars.push({
          el,
          centerX: (rect.left + rect.right) / 2 - rootRect.left,
        })
      })

      const lines = [...linesMap.values()].map((line) => {
        const width = Math.max(line.right - line.left, 1)
        const wavelength = width / 2
        const ribbonWidth = width * 1.35

        const layerPaths = WAVE_LAYERS.map((spec) => {
          const built = buildOceanLayerPath(
            ribbonWidth,
            unitAmp * spec.amp,
            unitThick * spec.thick,
            wavelength * spec.wl,
            spec.phase,
            unitAmp * spec.y,
          )
          return {
            d: built.d,
            height: built.height,
            opacity: spec.opacity,
          }
        })

        const maxLayerHeight = Math.max(...layerPaths.map((l) => l.height))
        const clipTop = line.bottom - fontSize * 0.02
        // Fit the band into whatever leading is open (padding); don't inflate viewBox.
        const room = Math.max(rootRect.height - clipTop, fontSize * 0.2)
        const clipHeight = Math.min(maxLayerHeight + fontSize * 0.06, room)

        return {
          ...line,
          width,
          wavelength,
          ribbonWidth,
          amplitude: letterAmplitude,
          layerPaths,
          pathEls: [],
          clipTop,
          clipHeight,
          ribbonY: clipTop + Math.max(0, (clipHeight - maxLayerHeight) * 0.15),
          maxLayerHeight,
        }
      })

      layout = {
        rootWidth: Math.max(rootRect.width, 1),
        rootHeight: Math.max(rootRect.height, 1),
        lines,
      }
      rebuildSvg()
      applyProgress(state.progress)
    }

    function scheduleMeasure() {
      if (measureRaf) cancelAnimationFrame(measureRaf)
      measureRaf = requestAnimationFrame(() => {
        measureRaf = 0
        measure()
      })
    }

    function startSweep() {
      killTween()
      state.progress = 0
      applyProgress(0)
      passTween = gsap.to(state, {
        progress: 1,
        duration: PASS_DURATION,
        ease: 'sine.inOut',
        onUpdate: () => applyProgress(state.progress),
        onComplete: () => {
          state.progress = 0
          applyProgress(0)
          passTween = null
          closeGap(0.4)
        },
      })
    }

    function playPass() {
      killTween()
      state.progress = 0
      applyProgress(0)
      // Open leading first so the SVG box includes the wave band, then sweep.
      killGap()
      gapTween = gsap.to(root, {
        paddingBottom: GAP_OPEN,
        duration: 0.22,
        ease: 'power2.out',
        onComplete: () => {
          gapTween = null
          measure()
          startSweep()
        },
      })
    }

    function cancelPass() {
      if (!passTween && state.progress === 0) {
        closeGap(0.25)
        return
      }
      killTween()
      passTween = gsap.to(state, {
        progress: 0,
        duration: CANCEL_DURATION,
        ease: 'power2.out',
        onUpdate: () => applyProgress(state.progress),
        onComplete: () => {
          passTween = null
          applyProgress(0)
          closeGap(0.3)
        },
      })
    }

    function onPointerEnter(event) {
      if (event.pointerType !== 'mouse') return
      if (performance.now() < ignoreMouseUntil) return
      if (playedThisHover) return
      playedThisHover = true
      playPass()
    }

    function onPointerLeave(event) {
      if (event.pointerType !== 'mouse') return
      if (performance.now() < ignoreMouseUntil) return
      playedThisHover = false
      cancelPass()
    }

    function onPointerUp(event) {
      if (event.pointerType === 'mouse') return
      ignoreMouseUntil = performance.now() + TOUCH_MOUSE_GUARD_MS
      playedThisHover = false
      playPass()
    }

    gsap.set(root, { paddingBottom: GAP_CLOSED })
    setWaveVisible(false)
    measure()

    const resizeObserver = new ResizeObserver(scheduleMeasure)
    resizeObserver.observe(root)
    window.addEventListener('resize', scheduleMeasure)

    root.addEventListener('pointerenter', onPointerEnter)
    root.addEventListener('pointerleave', onPointerLeave)
    root.addEventListener('pointerup', onPointerUp)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
      root.removeEventListener('pointerenter', onPointerEnter)
      root.removeEventListener('pointerleave', onPointerLeave)
      root.removeEventListener('pointerup', onPointerUp)
      if (measureRaf) cancelAnimationFrame(measureRaf)
      killTween()
      killGap()
      gsap.set(root, { clearProps: 'paddingBottom' })
      setWaveVisible(false)
      chars.forEach((el) => {
        el.style.transform = ''
      })
      while (svg.firstChild) svg.removeChild(svg.firstChild)
    }
  }, [rootRef])
}
