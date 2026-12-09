import { useEffect } from 'react'
import gsap from 'gsap'
import {
  flavourIndex,
  fruitFlavours,
  splitFlavourName,
} from '../data/fruitFlavours'

const HOLD = 4.5
const FADE = 0.6
const FLAVOUR_COUNT = fruitFlavours.length

function paintSlide(slide, flavour, index) {
  if (!slide || !flavour) return

  slide.dataset.tone = flavour.tone
  slide.style.backgroundColor = flavour.accent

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

function startFruitDrift(slide) {
  const fruits = slide.querySelectorAll('[data-moods-fruit]')
  fruits.forEach((fruit, i) => {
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
}

/**
 * Autoplay crossfade loop for the 8% moods section.
 * Pauses when off-screen; reduced-motion shows first flavour only.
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

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: reduce)', () => {
        paintSlide(slides[0], fruitFlavours[0], 0)
        gsap.set(slides[0], { autoAlpha: 1 })
        gsap.set(slides[1], { autoAlpha: 0 })
        if (live) {
          live.textContent = `${fruitFlavours[0].name}. ${fruitFlavours[0].description}`
        }
        return () => {}
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        paintSlide(slides[0], fruitFlavours[0], 0)
        paintSlide(slides[1], fruitFlavours[1], 1)
        gsap.set(slides[0], { autoAlpha: 1 })
        gsap.set(slides[1], { autoAlpha: 0 })
        if (live) {
          live.textContent = `${fruitFlavours[0].name}. ${fruitFlavours[0].description}`
        }

        startFruitDrift(slides[0])
        startFruitDrift(slides[1])

        const master = gsap.timeline({
          repeat: -1,
          paused: true,
        })

        // Two full flavour passes (even transition count) so slide 0 is
        // visible again when the timeline repeats — odd length would paint
        // the next flavour onto the visible slide.
        const steps = FLAVOUR_COUNT * 2
        for (let i = 0; i < steps; i += 1) {
          const nextIndex = (i + 1) % FLAVOUR_COUNT
          const front = i % 2
          const back = 1 - front
          const nextFlavour = fruitFlavours[nextIndex]

          master.to({}, { duration: HOLD - FADE })
          master.add(() => {
            paintSlide(slides[back], nextFlavour, nextIndex)
          })
          master.to(
            slides[back],
            { autoAlpha: 1, duration: FADE, ease: 'power2.inOut' },
            '<',
          )
          master.to(
            slides[front],
            { autoAlpha: 0, duration: FADE, ease: 'power2.inOut' },
            '<',
          )
          master.add(() => {
            slides[back].removeAttribute('aria-hidden')
            slides[front].setAttribute('aria-hidden', 'true')
            if (live) {
              live.textContent = `${nextFlavour.name}. ${nextFlavour.description}`
            }
          })
        }

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) master.play()
              else master.pause()
            })
          },
          { threshold: 0.35 },
        )
        observer.observe(section)

        return () => {
          observer.disconnect()
          master.kill()
        }
      })

      return () => mm.revert()
    }, section)

    return () => ctx.revert()
  }, [sectionRef])
}
