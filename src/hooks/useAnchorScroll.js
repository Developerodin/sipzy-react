import { useEffect } from 'react'
import { useScroll } from '../context/ScrollContext'
import { getPrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * Intercepts in-page hash links. #contact uses the manifesto cover scroll.
 */
export function useAnchorScroll() {
  const { scrollTo, scrollToContactCover } = useScroll()

  useEffect(() => {
    const onClick = (event) => {
      const link = event.target.closest('a[href^="#"]')
      if (!link) return
      const href = link.getAttribute('href')
      if (!href || href === '#') return

      const target = document.querySelector(href)
      if (!target) return

      event.preventDefault()

      const behavior = getPrefersReducedMotion() ? 'auto' : 'smooth'
      if (href === '#contact' && scrollToContactCover(behavior)) {
        return
      }
      scrollTo(target, { behavior })
    }

    document.addEventListener('click', onClick)

    const hash = window.location.hash
    if (hash === '#contact') {
      const jump = () => {
        scrollToContactCover('auto')
      }
      // Child section hooks register snap targets in the same commit; retry after layout.
      requestAnimationFrame(() => {
        jump()
        window.setTimeout(jump, 320)
      })
    }

    return () => document.removeEventListener('click', onClick)
  }, [scrollTo, scrollToContactCover])
}
