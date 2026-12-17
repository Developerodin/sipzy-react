import { useRef } from 'react'
import { ScrollProvider } from './context/ScrollContext'
import { useAnchorScroll } from './hooks/useAnchorScroll'
import { useReveal } from './hooks/useReveal'
import AgeGate from './components/AgeGate'
import SkipLink from './components/SkipLink'
import SiteHeader from './components/SiteHeader'
import HeroScroll from './components/HeroScroll'
import Ritual from './components/Ritual'
import FindYourSipzy from './components/FindYourSipzy'
import DuoCompare from './components/DuoCompare'
import ManifestoContact from './components/ManifestoContact'
import SiteFooter from './components/SiteFooter'
import './styles/styles.css'

function SipzySite() {
  const rootRef = useRef(null)
  useAnchorScroll()
  useReveal(rootRef)

  return (
    <div id="content" ref={rootRef}>
      <SkipLink />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <HeroScroll />
        <Ritual />
        <FindYourSipzy />
        <DuoCompare />
        <ManifestoContact />
      </main>
      <SiteFooter />
    </div>
  )
}

export default function App() {
  return (
    <ScrollProvider>
      <AgeGate />
      <SipzySite />
    </ScrollProvider>
  )
}
