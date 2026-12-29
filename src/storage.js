const SETTINGS_KEY = 'nook.settings'
const TODAY_KEY = 'nook.today'

export const PRESETS = {
  short: { focus: 25, break: 5 },
  long: { focus: 50, break: 10 },
}
export const LIMITS = { focus: 180, break: 60 }

const DEFAULTS = {
  length: 'short', // 'short' | 'long' | 'custom'
  custom: { focus: 40, break: 8 },
  sky: 'auto', // 'auto' | 'day' | 'sunset' | 'night'
  sound: 'off', // 'off' | 'rain' | 'cafe'
  volume: 0.5,
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {}
  } catch {
    return {}
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage is blocked or full: the timer still works, it just won't remember.
  }
}

export const clampMinutes = (value, max) =>
  Math.min(max, Math.max(1, Math.round(Number(value)) || 1))

export function loadSettings() {
  const s = read(SETTINGS_KEY)
  const oneOf = (key, options) => (options.includes(s[key]) ? s[key] : DEFAULTS[key])
  return {
    length: oneOf('length', ['short', 'long', 'custom']),
    custom: {
      focus: clampMinutes(s.custom?.focus ?? DEFAULTS.custom.focus, LIMITS.focus),
      break: clampMinutes(s.custom?.break ?? DEFAULTS.custom.break, LIMITS.break),
    },
    sky: oneOf('sky', ['auto', 'day', 'sunset', 'night']),
    sound: oneOf('sound', ['off', 'rain', 'cafe']),
    volume: s.volume >= 0 && s.volume <= 1 ? Number(s.volume) : DEFAULTS.volume,
  }
}

export const saveSettings = (settings) => write(SETTINGS_KEY, settings)

export const lengthsFor = ({ length, custom }) => PRESETS[length] ?? custom

// Local calendar date, so "today" rolls over at the user's midnight.
function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

export function loadToday() {
  const saved = read(TODAY_KEY)
  const date = dateKey()
  return saved.date === date && saved.minutes > 0
    ? { date, minutes: Number(saved.minutes) }
    : { date, minutes: 0 }
}

export function addToToday(minutes) {
  // Re-read first, so a second open tab doesn't overwrite this one's minutes.
  const today = loadToday()
  const next = { ...today, minutes: today.minutes + minutes }
  write(TODAY_KEY, next)
  return next
}
