// Works out how the sky should look at a given moment. Sunrise and sunset are
// estimated from the date and time zone alone, so there's no need to ask for
// anyone's location. Expect them to be within about an hour of the real ones.

const LATITUDE = (40 * Math.PI) / 180 // a middle latitude, north or south

const clamp = (n) => Math.min(1, Math.max(0, n))
const ramp = (n, from, to) => clamp((n - from) / (to - from))

export function sunTimes(dayOfYear, { south = false, summerTime = false } = {}) {
  const season = Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365)
  const tilt = ((-23.44 * Math.PI) / 180) * season * (south ? -1 : 1)
  const halfDay = (Math.acos(-Math.tan(LATITUDE) * Math.tan(tilt)) * 12) / Math.PI
  const noon = summerTime ? 13 : 12
  return { sunrise: noon - halfDay, sunset: noon + halfDay }
}

// How far a body has crossed the sky: 0 is rising, 1 is setting, and anything
// outside that is below the horizon.
function across(hour, highest, hoursUp) {
  const fromHighest = ((hour - highest + 36) % 24) - 12
  return 0.5 + fromHighest / hoursUp
}

// sky: the look that text and hills should match
// sunsetOpacity, nightOpacity: how much those skies cover the day sky
// sun, moon: how far each has crossed the sky
export function skyAtHour(hour, { sunrise, sunset }) {
  // Hours into daylight, counted from the nearer end; negative after dark.
  const daylight = Math.min(hour - sunrise, sunset - hour)
  const nightOpacity = 1 - ramp(daylight, -0.9, -0.2)
  const sunsetOpacity = 1 - ramp(daylight, 0.8, 1.15)
  const noon = (sunrise + sunset) / 2
  return {
    sky: nightOpacity > 0.5 ? 'night' : sunsetOpacity > 0.5 ? 'sunset' : 'day',
    sunsetOpacity,
    nightOpacity,
    sun: across(hour, noon, sunset - sunrise),
    moon: across(hour, noon + 12, 24 - (sunset - sunrise)),
  }
}

export function sunTimesOn(date) {
  const year = date.getFullYear()
  const january = new Date(year, 0, 1).getTimezoneOffset()
  const july = new Date(year, 6, 1).getTimezoneOffset()
  const midnight = new Date(year, date.getMonth(), date.getDate())
  const dayOfYear = Math.round((midnight - new Date(year, 0, 1)) / 864e5) + 1
  return sunTimes(dayOfYear, {
    south: january < july, // clocks go forward in January only in the south
    summerTime: date.getTimezoneOffset() < Math.max(january, july),
  })
}

// The hour the sky should show: the real one, or a fitting one for a sky
// picked by hand.
export function hourFor(choice, date, { sunrise, sunset }) {
  const dayLength = sunset - sunrise
  switch (choice) {
    case 'day':
      return sunrise + 0.3 * dayLength
    case 'sunset':
      return sunset - 0.04 * dayLength
    case 'night':
      return (sunset + 0.3 * (24 - dayLength)) % 24
    default:
      return date.getHours() + date.getMinutes() / 60
  }
}

// Hours to travel between two times of day. Forward, as time does, unless
// rewinding is much shorter (sunset back to day, night back to sunset).
export function hoursBetween(from, to) {
  const forward = (to - from + 24) % 24
  return forward > 13.7 ? forward - 24 : forward
}
