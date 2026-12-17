import { useEffect, useRef } from 'react'
import { useScroll } from '../context/ScrollContext'
import { useManifestoFizz } from '../hooks/useManifestoFizz'
import { getPrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

export default function ManifestoContact() {
  const sectionRef = useRef(null)
  const fizzRef = useRef(null)
  const { registerContactCover, isScrollingDown, scrollTo } = useScroll()

  useManifestoFizz(fizzRef)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const sticky = section.querySelector('.mc-sticky')
    const spacer = section.querySelector('[data-mc-spacer]')
    const from = section.querySelector('[data-mc-from]')
    const to = section.querySelector('[data-mc-to]')
    const pourFill = to?.querySelector('.pour-fill')
    if (!sticky || !spacer || !from || !to) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let ticking = false
    let inView = false
    let alive = true

    function clamp01(value) {
      return Math.min(1, Math.max(0, value))
    }

    function scrubDistance() {
      return Math.max(
        1,
        sticky.offsetHeight + spacer.offsetHeight - window.innerHeight,
      )
    }

    function progress() {
      return clamp01(-section.getBoundingClientRect().top / scrubDistance())
    }

    function contactScrollY() {
      return section.offsetTop + scrubDistance()
    }

    function syncPourFill(p) {
      if (!pourFill) return
      if (reduceMotion.matches) {
        pourFill.classList.add('is-filled')
        return
      }
      if (p >= 0.86 && isScrollingDown()) {
        if (!pourFill.classList.contains('is-filled')) {
          pourFill.classList.add('is-filled')
        }
        return
      }
      if (p < 0.2) {
        pourFill.classList.remove('is-filled')
      }
    }

    function paint() {
      if (!alive) return
      ticking = false
      if (reduceMotion.matches) {
        from.style.transform = ''
        to.style.transform = ''
        syncPourFill(1)
        return
      }
      const p = progress()
      from.style.transform = `translate3d(${p * 100}%, 0, 0)`
      to.style.transform = `translate3d(${(p - 1) * 100}%, 0, 0)`
      syncPourFill(p)
    }

    function requestPaint() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(paint)
    }

    const scrollToContactCover = (behavior = 'smooth') => {
      if (reduceMotion.matches || getPrefersReducedMotion()) {
        scrollTo(to, { behavior })
        return true
      }
      scrollTo(contactScrollY(), { behavior })
      requestPaint()
      return true
    }

    const unregister = registerContactCover(scrollToContactCover)

    function settleContactHash() {
      if (location.hash !== '#contact') return
      scrollToContactCover('auto')
    }

    const viewObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          inView = entry.isIntersecting
          if (inView) requestPaint()
        })
      },
      { rootMargin: '20% 0px' },
    )

    const onScroll = () => {
      if (
        inView ||
        Math.abs(section.getBoundingClientRect().top) < window.innerHeight * 1.2
      ) {
        requestPaint()
      }
    }

    viewObserver.observe(section)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', requestPaint)
    reduceMotion.addEventListener('change', requestPaint)
    window.addEventListener('hashchange', settleContactHash)
    window.addEventListener('load', settleContactHash)

    requestPaint()
    settleContactHash()

    return () => {
      alive = false
      unregister()
      viewObserver.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', requestPaint)
      reduceMotion.removeEventListener('change', requestPaint)
      window.removeEventListener('hashchange', settleContactHash)
      window.removeEventListener('load', settleContactHash)
    }
  }, [registerContactCover, isScrollingDown, scrollTo])

  return (
    <section
      className="mc-push"
      data-mc-push
      ref={sectionRef}
      aria-label="Manifesto to contact"
    >
      <div className="mc-sticky">
        <div className="mc-stage">
          <section
            className="manifesto mc-panel"
            data-mc-from
          >
            <div className="manifesto-shape" aria-hidden="true" />
            <div
              className="manifesto-fizz"
              ref={fizzRef}
              aria-hidden="true"
            />
            <div className="manifesto-inner section-pad reveal">
              <p className="kicker">Our kind of night</p>
              <h2>
                Less planning.
                <br />
                More <em>plot twists.</em>
              </h2>
              <p>
                Sipzy is made for people who bring the playlist, save the group
                chat and know the best stories rarely start with “we stayed
                in.”
              </p>
            </div>
          </section>
          <section
            className="contact section-pad mc-panel"
            id="contact"
            data-mc-to
          >
            <div className="contact-props" aria-hidden="true">
              <img
                className="contact-prop contact-prop--cranberry"
                src="/assets/props/cranberry.webp"
                alt=""
                width="495"
                height="475"
                loading="lazy"
                decoding="async"
              />
              <img
                className="contact-prop contact-prop--mango"
                src="/assets/props/mango.webp"
                alt=""
                width="601"
                height="414"
                loading="lazy"
                decoding="async"
              />
              <img
                className="contact-prop contact-prop--jamun"
                src="/assets/props/jamun.webp"
                alt=""
                width="530"
                height="406"
                loading="lazy"
                decoding="async"
              />
              <img
                className="contact-prop contact-prop--orange"
                src="/assets/props/orange.webp"
                alt=""
                width="571"
                height="451"
                loading="lazy"
                decoding="async"
              />
              <img
                className="contact-prop contact-prop--watermelon"
                src="/assets/props/watermelon.webp"
                alt=""
                width="543"
                height="448"
                loading="lazy"
                decoding="async"
              />
              <img
                className="contact-prop contact-prop--lemon"
                src="/assets/props/lemon.webp"
                alt=""
                width="523"
                height="498"
                loading="lazy"
                decoding="async"
              />
              <img
                className="contact-prop contact-prop--mint"
                src="/assets/props/mint-lime.webp"
                alt=""
                width="484"
                height="468"
                loading="lazy"
                decoding="async"
              />
            </div>
            <p className="kicker reveal">Stockists · Events · Collaborations</p>
            <h2 className="reveal">
              Let’s make the
              <br />
              <em className="pour-fill">next pour pop.</em>
            </h2>
          </section>
        </div>
      </div>
      <div className="mc-spacer" aria-hidden="true" data-mc-spacer />
    </section>
  )
}
