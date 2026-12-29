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

// sky: the look that text and hills should match
// sunsetOpacity, nightOpacity: how much those skies cover the day sky
// light: which body is up, and how far across the sky it is (0 to 1)
export function skyAtHour(hour, { sunrise, sunset }) {
  // Hours into daylight, counted from the nearer end; negative after dark.
  const daylight = Math.min(hour - sunrise, sunset - hour)
  const nightOpacity = 1 - ramp(daylight, -0.9, -0.2)
  const sunsetOpacity = 1 - ramp(daylight, 0.8, 1.15)
  const sky = nightOpacity > 0.5 ? 'night' : sunsetOpacity > 0.5 ? 'sunset' : 'day'

  const dayLength = sunset - sunrise
  const light =
    daylight >= 0
      ? { body: sky === 'day' ? 'sun' : 'low-sun', across: (hour - sunrise) / dayLength }
      : { body: 'moon', across: ((hour - sunset + 24) % 24) / (24 - dayLength) }

  return { sky, sunsetOpacity, nightOpacity, light }
}

export function skyNow(date) {
  const year = date.getFullYear()
  const january = new Date(year, 0, 1).getTimezoneOffset()
  const july = new Date(year, 6, 1).getTimezoneOffset()
  const dayOfYear = Math.round((new Date(year, date.getMonth(), date.getDate()) - new Date(year, 0, 1)) / 864e5) + 1
  const times = sunTimes(dayOfYear, {
    south: january < july, // clocks go forward in January only in the south
    summerTime: date.getTimezoneOffset() < Math.max(january, july),
  })
  return skyAtHour(date.getHours() + date.getMinutes() / 60, times)
}

// Skies picked by hand hold still.
export const PICKED_SKIES = {
  day: { sky: 'day', sunsetOpacity: 0, nightOpacity: 0, light: { body: 'sun', across: 0.3 } },
  sunset: { sky: 'sunset', sunsetOpacity: 1, nightOpacity: 0, light: { body: 'low-sun', across: 0.96 } },
  night: { sky: 'night', sunsetOpacity: 1, nightOpacity: 1, light: { body: 'moon', across: 0.3 } },
}
