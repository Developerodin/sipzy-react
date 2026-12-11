import { useEffect } from 'react'
import gsap from 'gsap'
import {
  flavourIndex,
  fruitFlavours,
  splitFlavourName,
} from '../data/fruitFlavours'

const HOLD = 4.5
const TRAVEL = 0.75
const FLAVOUR_COUNT = fruitFlavours.length
const LONG_NAME_IDS = new Set(['watermelon', 'cranberry'])
const INDEX_OPACITY = 0.25

const EXIT = { x: -120, y: 180 }
const ENTER_TOP = { x: 0, y: -220 }
const ENTER_TOP_RIGHT = { x: 160, y: -200 }

function nameFitFor(flavour) {
  return LONG_NAME_IDS.has(flavour?.id) ? 'long' : 'normal'
}

function travelParts(slide) {
  if (!slide) {
    return { title: null, copy: null, fruits: [], bottleImg: null, index: null }
  }
  return {
    title: slide.querySelector('.eight-moods-title'),
    copy: slide.querySelector('.eight-moods-copy'),
    fruits: [...slide.querySelectorAll('[data-moods-fruit]')],
    bottleImg: slide.querySelector('[data-moods-bottle]'),
    index: slide.querySelector('[data-moods-index]'),
  }
}

function contentTargets(parts) {
  return [parts.title, parts.copy, ...parts.fruits].filter(Boolean)
}

function paintSlide(slide, flavour, index) {
  if (!slide || !flavour) return

  slide.dataset.tone = flavour.tone
  slide.dataset.nameFit = nameFitFor(flavour)
  slide.style.backgroundColor = 'transparent'

  const indexEl = slide.querySelector('[data-moods-index]')
  const leftEl = slide.querySelector('[data-moods-left]')
  const rightEl = slide.querySelector('[data-moods-right]')
  const bottleImg = slide.querySelector('[data-moods-bottle]')
  const lineEl = slide.querySelector('[data-moods-line]')
  const descEl = slide.querySelector('[data-moods-desc]')
  const fruits = slide.querySelectorAll('[data-moods-fruit]')

  const { left, right } = splitFlavourName(flavour.name)

  if (indexEl) indexEl.textContent = flavourIndex(index)
  if (leftEl) leftEl.textContent = left
  if (rightEl) rightEl.textContent = right
  if (lineEl) lineEl.textContent = flavour.line
  if (descEl) descEl.textContent = flavour.description

  if (bottleImg) {
    bottleImg.src = flavour.bottle
    bottleImg.alt = `Sipzy ${flavour.name} 8% bottle`
  }

  fruits.forEach((img) => {
    img.src = flavour.fruit
    img.alt = ''
  })
}

/** Kill only infinite float tweens — never master timeline travel tweens. */
function killFloat(parts) {
  if (!parts) return
  const targets = [...parts.fruits, parts.bottleImg].filter(Boolean)
  targets.forEach((el) => {
    gsap.getTweensOf(el).forEach((tween) => {
      if (tween.repeat() === -1) tween.kill()
    })
  })
}

function startFloat(parts) {
  killFloat(parts)

  parts.fruits.forEach((fruit, i) => {
    const ampY = 10 + i * 6
    const ampX = 4 + i * 3
    const duration = 2.4 + i * 0.45
    gsap.to(fruit, {
      y: ampY,
      x: ampX,
      rotation: i % 2 === 0 ? 6 : -5,
      duration,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      delay: i * 0.18,
    })
  })

  if (parts.bottleImg) {
    gsap.to(parts.bottleImg, {
      y: 8,
      x: 3,
      rotation: 2,
      duration: 2.8,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    })
  }
}

/**
 * Autoplay flavour loop for the 8% moods section.
 * Diagonal travel + float; pauses when off-screen; reduced-motion shows first flavour only.
 */
export function useEightMoods(sectionRef) {
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const slides = [
      section.querySelector('[data-moods-slide="0"]'),
      section.querySelector('[data-moods-slide="1"]'),
    ]
    const live = section.querySelector('[data-moods-live]')
    if (!slides[0] || !slides[1]) return undefined

    const parts = [travelParts(slides[0]), travelParts(slides[1])]

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: reduce)', () => {
        const first = fruitFlavours[0]
        paintSlide(slides[0], first, 0)
        section.style.backgroundColor = first.accent
        gsap.set(slides[0], { autoAlpha: 1 })
        gsap.set(slides[1], { autoAlpha: 0 })
        if (parts[0].index) gsap.set(parts[0].index, { opacity: INDEX_OPACITY })
        if (live) {
          live.textContent = `${first.name}. ${first.description}`
        }
        return () => {}
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const first = fruitFlavours[0]
        paintSlide(slides[0], first, 0)
        paintSlide(slides[1], fruitFlavours[1], 1)
        section.style.backgroundColor = first.accent

        gsap.set(slides[0], { autoAlpha: 1 })
        gsap.set(slides[1], { autoAlpha: 0 })
        if (parts[0].index) gsap.set(parts[0].index, { opacity: INDEX_OPACITY })
        if (parts[1].index) gsap.set(parts[1].index, { opacity: 0 })
        if (live) {
          live.textContent = `${first.name}. ${first.description}`
        }

        const introTargets = contentTargets(parts[0])
        gsap.set(introTargets, {
          x: ENTER_TOP.x,
          y: ENTER_TOP.y,
          autoAlpha: 0,
        })

        const intro = gsap.timeline({ paused: true })
        intro.to(introTargets, {
          x: 0,
          y: 0,
          autoAlpha: 1,
          duration: TRAVEL,
          ease: 'power3.out',
          stagger: { each: 0.04, from: 'start' },
        })
        intro.add(() => startFloat(parts[0]))

        const master = gsap.timeline({
          repeat: -1,
          paused: true,
        })

        // Two full flavour passes (even transition count) so slide 0 is
        // visible again when the timeline repeats.
        const steps = FLAVOUR_COUNT * 2
        for (let i = 0; i < steps; i += 1) {
          const nextIndex = (i + 1) % FLAVOUR_COUNT
          const front = i % 2
          const back = 1 - front
          const nextFlavour = fruitFlavours[nextIndex]
          const outParts = parts[front]
          const inParts = parts[back]
          const outTargets = contentTargets(outParts)
          const inTargets = contentTargets(inParts)
          const outFloatables = [
            ...outParts.fruits,
            outParts.bottleImg,
          ].filter(Boolean)

          master.to({}, { duration: HOLD - TRAVEL })
          master.add(() => {
            killFloat(outParts)
            killFloat(inParts)
            // Settle float offset so exit starts from rest
            gsap.set(outFloatables, { x: 0, y: 0, rotation: 0 })
            paintSlide(slides[back], nextFlavour, nextIndex)
            gsap.set(inTargets, {
              x: ENTER_TOP_RIGHT.x,
              y: ENTER_TOP_RIGHT.y,
              autoAlpha: 0,
            })
            if (inParts.index) gsap.set(inParts.index, { opacity: 0 })
            gsap.set(slides[back], { autoAlpha: 1 })
          })
          master.to(
            outTargets,
            {
              x: EXIT.x,
              y: EXIT.y,
              autoAlpha: 0,
              duration: TRAVEL,
              ease: 'power2.in',
              stagger: { each: 0.03, from: 'end' },
            },
            '>',
          )
          master.to(
            inTargets,
            {
              x: 0,
              y: 0,
              autoAlpha: 1,
              duration: TRAVEL,
              ease: 'power3.out',
              stagger: { each: 0.04, from: 'start' },
            },
            '<0.08',
          )
          master.to(
            section,
            {
              backgroundColor: nextFlavour.accent,
              duration: TRAVEL,
              ease: 'power2.inOut',
            },
            '<',
          )
          if (outParts.index) {
            master.to(
              outParts.index,
              { opacity: 0, duration: TRAVEL, ease: 'power2.inOut' },
              '<',
            )
          }
          if (inParts.index) {
            master.to(
              inParts.index,
              {
                opacity: INDEX_OPACITY,
                duration: TRAVEL,
                ease: 'power2.inOut',
              },
              '<',
            )
          }
          master.add(() => {
            gsap.set(slides[front], { autoAlpha: 0 })
            gsap.set(outTargets, { x: 0, y: 0, autoAlpha: 1 })
            if (outParts.bottleImg) {
              gsap.set(outParts.bottleImg, { x: 0, y: 0, rotation: 0 })
            }
            if (outParts.index) {
              gsap.set(outParts.index, { opacity: INDEX_OPACITY })
            }
            startFloat(inParts)
            slides[front].setAttribute('aria-hidden', 'true')
            slides[back].removeAttribute('aria-hidden')
            if (live) {
              live.textContent = `${nextFlavour.name}. ${nextFlavour.description}`
            }
          })
        }

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                if (intro.progress() < 1) intro.play()
                else master.play()
              } else {
                intro.pause()
                master.pause()
              }
            })
          },
          { threshold: 0.35 },
        )
        observer.observe(section)

        intro.eventCallback('onComplete', () => {
          master.play()
        })

        return () => {
          observer.disconnect()
          intro.kill()
          master.kill()
        }
      })

      return () => mm.revert()
    }, section)

    return () => ctx.revert()
  }, [sectionRef])
}
