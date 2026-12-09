import { Fragment, useRef } from 'react'
import { useIntroWave } from '../hooks/useIntroWave'

const WAVE_LINE = 'Cocktails that come'

function WaveLine() {
  const waveRef = useRef(null)
  useIntroWave(waveRef)

  const words = WAVE_LINE.split(' ')

  return (
    <span className="intro-wave" ref={waveRef}>
      <span className="intro-wave__sr">{WAVE_LINE}</span>
      <span className="intro-wave__visual" aria-hidden="true">
        <span className="intro-wave__glyphs">
          {words.map((word, wordIndex) => (
            <Fragment key={`${word}-${wordIndex}`}>
              <span className="intro-wave__word">
                {[...word].map((char, charIndex) => (
                  <span
                    className="intro-wave__char"
                    key={`${wordIndex}-${charIndex}`}
                  >
                    {char}
                  </span>
                ))}
              </span>
              {wordIndex < words.length - 1 ? (
                <span className="intro-wave__char intro-wave__char--space">
                  {' '}
                </span>
              ) : null}
            </Fragment>
          ))}
        </span>
      </span>
      <svg
        className="intro-wave__svg"
        aria-hidden="true"
        focusable="false"
      />
    </span>
  )
}

export default function IntroStory() {
  return (
    <section
      className="intro section-pad section-cover"
      id="story"
    >
      <div className="intro-orbit-wrap" aria-hidden="true">
        <div className="intro-orbit">
          <span>8%</span>
          <span>16%</span>
        </div>
        <div className="intro-orbit-cap">
          <img
            src="/assets/products-webp/16/steel%20cap.png"
            alt=""
            width={160}
            height={160}
            decoding="async"
          />
          <span className="intro-orbit-cap__shine" />
        </div>
      </div>
      <p className="kicker reveal">This is Sipzy</p>
      <h2 className="display-copy reveal">
        <WaveLine />
        <br />
        <em>ready for the moment.</em>
      </h2>
      <div className="intro-grid reveal">
        <p>
          Forget the shaker, the measurements and the “who’s making the drinks?”
          debate. Sipzy brings fruit-led cocktail moods straight to the bottle.
        </p>
        <p>
          Cold from the fridge. Bright on the table. Built for house parties,
          rooftop plans, late-night playlists and everything that happens in
          between.
        </p>
      </div>
    </section>
  )
}
