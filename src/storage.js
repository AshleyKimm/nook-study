// What this browser remembers without an account.
import { EMPTY_STATS, addSession, dayKey, weekKey } from './stats.js'
import { STOPWATCH } from './timer.js'

const SETTINGS_KEY = 'nook.settings'
const STATS_KEY = 'nook.stats'
const OLD_TODAY_KEY = 'nook.today' // used by the first version

export const PRESETS = {
  short: { focus: 25, break: 5 },
  long: { focus: 50, break: 10 },
  stopwatch: STOPWATCH,
}
export const LIMITS = { focus: 180, break: 60 }

const DEFAULTS = {
  length: 'short', // 'short' | 'long' | 'custom' | 'stopwatch'
  custom: { focus: 40, break: 8 },
  face: 'timer', // what the big display shows in a session: 'timer' | 'clock'
  sky: 'auto', // 'auto' | 'day' | 'sunset' | 'night'
  sound: 'off', // 'off' | 'rain' | 'cafe'
  volume: 0.5,
}

export function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage is blocked or full: Nook still works, it just won't remember.
  }
}

export const clampMinutes = (value, max) =>
  Math.min(max, Math.max(1, Math.round(Number(value)) || 1))

// Saved settings may be old, incomplete or edited, so check every field.
export function cleanSettings(saved) {
  const s = saved ?? {}
  const oneOf = (key, options) => (options.includes(s[key]) ? s[key] : DEFAULTS[key])
  return {
    length: oneOf('length', ['short', 'long', 'custom', 'stopwatch']),
    custom: {
      focus: clampMinutes(s.custom?.focus ?? DEFAULTS.custom.focus, LIMITS.focus),
      break: clampMinutes(s.custom?.break ?? DEFAULTS.custom.break, LIMITS.break),
    },
    face: oneOf('face', ['timer', 'clock']),
    sky: oneOf('sky', ['auto', 'day', 'sunset', 'night']),
    sound: oneOf('sound', ['off', 'rain', 'cafe']),
    volume: s.volume >= 0 && s.volume <= 1 ? Number(s.volume) : DEFAULTS.volume,
  }
}

export const loadSettings = () => cleanSettings(read(SETTINGS_KEY))
export const saveSettings = (settings) => write(SETTINGS_KEY, settings)
export const lengthsFor = ({ length, custom }) => PRESETS[length] ?? custom

export function loadStats() {
  const saved = read(STATS_KEY)
  if (saved) return { ...EMPTY_STATS, ...saved }
  const old = read(OLD_TODAY_KEY)
  const now = new Date()
  const isToday = old?.minutes > 0 && old.date === `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
  if (!isToday) return EMPTY_STATS
  const { minutes } = old
  return { ...EMPTY_STATS, day: dayKey(now), dayMinutes: minutes, week: weekKey(now), weekMinutes: minutes, streak: 1, bestWeek: minutes }
}

export function recordLocally(minutes) {
  // Read again first, so a second open tab isn't overwritten.
  const stats = addSession(loadStats(), minutes, new Date())
  write(STATS_KEY, stats)
  return stats
}

export function clearLocalStats() {
  write(STATS_KEY, null)
  write(OLD_TODAY_KEY, null)
}
