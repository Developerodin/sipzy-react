import { useRef } from 'react'
import {
  flavourIndex,
  fruitFlavours,
  splitFlavourName,
} from '../data/fruitFlavours'
import { useEightMoods } from '../hooks/useEightMoods'

const FRUIT_SLOTS = ['a', 'b', 'c']
const LONG_NAME_IDS = new Set(['watermelon', 'cranberry'])

function MoodSlide({ flavour, index, slideIndex }) {
  const { left, right } = splitFlavourName(flavour.name)
  const nameFit = LONG_NAME_IDS.has(flavour.id) ? 'long' : 'normal'

  return (
    <div
      className="eight-moods-slide"
      data-moods-slide={slideIndex}
      data-tone={flavour.tone}
      data-name-fit={nameFit}
      aria-hidden={slideIndex === 1 ? true : undefined}
    >
      <div className="eight-moods-stage">
        <span className="eight-moods-index" data-moods-index aria-hidden="true">
          {flavourIndex(index)}
        </span>

        <div className="eight-moods-title">
          <span className="eight-moods-left" data-moods-left>
            {left}
          </span>
          <div className="eight-moods-bottle">
            <img
              data-moods-bottle
              src={flavour.bottle}
              alt={
                slideIndex === 0
                  ? `Sipzy ${flavour.name} 8% bottle`
                  : ''
              }
              decoding="async"
              draggable={false}
            />
          </div>
          <span className="eight-moods-right" data-moods-right>
            {right}
          </span>
        </div>

        {FRUIT_SLOTS.map((slot) => (
          <img
            key={slot}
            className={`eight-moods-fruit eight-moods-fruit--${slot}`}
            data-moods-fruit
            src={flavour.fruit}
            alt=""
            aria-hidden="true"
            decoding="async"
            draggable={false}
          />
        ))}
      </div>

      <div className="eight-moods-copy">
        <p className="eight-moods-line" data-moods-line>
          {flavour.line}
        </p>
        <p className="eight-moods-desc" data-moods-desc>
          {flavour.description}
        </p>
      </div>
    </div>
  )
}

export default function EightMoods() {
  const sectionRef = useRef(null)
  useEightMoods(sectionRef)

  const first = fruitFlavours[0]
  const second = fruitFlavours[1]

  return (
    <section
      id="moods"
      className="eight-moods"
      ref={sectionRef}
      aria-label="Sipzy 8% flavour moods"
      style={{ backgroundColor: first.accent }}
    >
      <MoodSlide flavour={first} index={0} slideIndex={0} />
      <MoodSlide flavour={second} index={1} slideIndex={1} />
      <p className="visually-hidden" data-moods-live aria-live="polite">
        {first.name}. {first.description}
      </p>
    </section>
  )
}
