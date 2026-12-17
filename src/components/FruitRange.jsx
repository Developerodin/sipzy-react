import { useRef, useState } from 'react'
import {
  fruitLines,
  fruitProducts,
  longestWordLen,
} from '../data/fruitRange'

function RailIcon({ direction }) {
  const d =
    direction === 'prev'
      ? 'M19 12H5M11 6l-6 6 6 6'
      : 'M5 12h14M13 6l6 6-6 6'

  return (
    <svg className="fruit-range-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function FruitRange() {
  const [lineId, setLineId] = useState('easy')
  const listRef = useRef(null)
  const line = fruitLines.find((entry) => entry.id === lineId) ?? fruitLines[0]
  const products = fruitProducts.filter((product) => product.lineId === line.id)

  function scrollRail(direction) {
    listRef.current?.scrollBy({
      left: direction * window.innerWidth * 0.62,
    })
  }

  return (
    <section
      id="range"
      className="fruit-range"
      data-bold={line.bold ? 'true' : 'false'}
      aria-label="Pick your fruit"
    >
      <div className="range-head">
        <h2 className="reveal">Pick your fruit</h2>
        <p aria-live="polite">{line.intro}</p>
        <div className="switch" role="group" aria-label="Choose a line">
          {fruitLines.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={lineId === entry.id}
              onClick={() => setLineId(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="columns" aria-label={line.label} ref={listRef}>
        {products.map((product) => (
          <li
            key={product.id}
            style={{
              '--ground': product.ground,
              '--on': product.on,
            }}
          >
            <div
              className="fruit-col"
              tabIndex={0}
              aria-label={`${product.name}, ${product.abv}`}
            >
              <img
                className="col-prop"
                src={product.prop}
                alt=""
                width={product.propW}
                height={product.propH}
                loading="lazy"
                decoding="async"
              />
              <img
                className="pack"
                src={product.pack}
                alt=""
                width={product.packW}
                height={product.packH}
                loading="lazy"
                decoding="async"
                style={{ '--ratio': product.packW / product.packH }}
              />
              <span className="col-text">
                <strong style={{ '--len': longestWordLen(product.name) }}>
                  {product.name}
                </strong>
                <span className="tagline">{product.tagline}</span>
                <span className="meta">{product.abv}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="rail-nav">
        <button
          type="button"
          className="round"
          aria-label="Previous flavours"
          onClick={() => scrollRail(-1)}
        >
          <RailIcon direction="prev" />
        </button>
        <button
          type="button"
          className="round"
          aria-label="More flavours"
          onClick={() => scrollRail(1)}
        >
          <RailIcon direction="next" />
        </button>
      </div>
    </section>
  )
}
