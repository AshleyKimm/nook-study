import { memo } from 'react'

// Small seeded generator, so the stars stay put between renders and visits.
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

const random = seeded(77)
// Squaring the height gathers more stars toward the top of the sky.
const makeStars = (count, min, max) =>
  Array.from({ length: count }, () => ({
    left: `${random() * 100}%`,
    top: `${random() ** 1.5 * 82}%`,
    size: min + random() * (max - min),
    seconds: 4 + random() * 6,
  }))
const STILL_STARS = makeStars(130, 1, 2)
const TWINKLING_STARS = makeStars(38, 2, 3.4)

const Stars = memo(function Stars() {
  return (
    <>
      {STILL_STARS.map((s, i) => (
        <i key={i} className="star" style={{ left: s.left, top: s.top, width: s.size, height: s.size }} />
      ))}
      {TWINKLING_STARS.map((s, i) => (
        <i
          key={i}
          className="star star-twinkle"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            animationDuration: `${s.seconds}s`,
            animationDelay: `${-s.seconds * ((i * 0.37) % 1)}s`,
          }}
        />
      ))}
    </>
  )
})

// start: how far across the sky the cloud already is when the page opens.
const CLOUDS = [
  { top: 9, width: 380, seconds: 260, start: 0.24, opacity: 0.9 },
  { top: 21, width: 230, seconds: 340, start: 0.72, opacity: 0.65 },
  { top: 34, width: 460, seconds: 220, start: 0.86, opacity: 0.8 },
  { top: 47, width: 260, seconds: 300, start: 0.3, opacity: 0.55 },
  { top: 60, width: 340, seconds: 280, start: 0.56, opacity: 0.6 },
]

const Clouds = memo(function Clouds() {
  return CLOUDS.map((c, i) => (
    <svg
      key={i}
      className="cloud"
      viewBox="0 0 200 80"
      style={{
        top: `${c.top}%`,
        width: `min(${c.width}px, 62vw)`,
        opacity: c.opacity,
        animationDuration: `${c.seconds}s`,
        animationDelay: `${-c.seconds * c.start}s`,
      }}
    >
      <path d="M28 70a19 19 0 0 1-2-38 27 27 0 0 1 45-13 34 34 0 0 1 59 9 23 23 0 0 1 33 13 15 15 0 0 1 9 29z" />
    </svg>
  ))
})

// Both bodies rise on the left, pass above the timer and set on the right.
function Body({ name, across, low }) {
  const height = Math.max(0, Math.sin(Math.PI * across)) ** 0.25
  const below = Math.max(0, -across, across - 1) // sinks behind the hills
  const y = 86 - 73 * height + 60 * below
  return (
    <div
      className={`body ${name}`}
      data-low={low}
      style={{ transform: `translate(calc(${across * 100}vw - 50%), calc(${y}vh - 50%))` }}
    />
  )
}

// The skies are stacked day, sunset, night; see skyClock.js for the blending.
export function Sky({ sky, sunsetOpacity, nightOpacity, sun, moon }) {
  const layers = [
    ['day', sunsetOpacity === 1 ? 0 : 1],
    ['sunset', nightOpacity === 1 ? 0 : sunsetOpacity],
    ['night', nightOpacity],
  ]
  return (
    <div className="sky" aria-hidden="true">
      {layers.map(([name, opacity]) => (
        <div
          key={name}
          className={`sky-layer sky-${name}`}
          style={{ opacity, visibility: opacity ? 'visible' : 'hidden' }}
        >
          {name === 'night' ? <Stars /> : <Clouds />}
        </div>
      ))}
      <Body name="sun" across={sun} low={sky !== 'day'} />
      <Body name="moon" across={moon} />
      <svg className="hills" viewBox="0 0 1440 200" preserveAspectRatio="none">
        <path className="hill-back" d="M0 62C190 4 380 8 610 50s420 38 830-34v184H0z" />
        <path className="hill-front" d="M0 84c260-34 470 2 720 6s470-44 720-8v118H0z" />
      </svg>
    </div>
  )
}
