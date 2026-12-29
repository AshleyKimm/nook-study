// Study statistics. Days and weeks are the user's own local dates, written as
// 'YYYY-MM-DD'; a week is named after its Monday.

export function dayKey(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function daysBefore(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - days)
}

export const weekKey = (date) => dayKey(daysBefore(date, (date.getDay() + 6) % 7))

export const EMPTY_STATS = {
  day: '', // last day with a finished session
  dayMinutes: 0,
  week: '',
  weekMinutes: 0,
  streak: 0, // days in a row, up to and including `day`
  bestSession: 0,
  bestWeek: 0,
}

// Saved numbers describe the last session. This is what they mean right now:
// yesterday's minutes aren't today's, and a missed day ends a streak.
export function currentStats(stats, date) {
  const today = dayKey(date)
  const streakAlive = stats.day === today || stats.day === dayKey(daysBefore(date, 1))
  return {
    ...stats,
    dayMinutes: stats.day === today ? stats.dayMinutes : 0,
    weekMinutes: stats.week === weekKey(date) ? stats.weekMinutes : 0,
    streak: streakAlive ? stats.streak : 0,
  }
}

export function addSession(stats, minutes, date) {
  const now = currentStats(stats, date)
  const today = dayKey(date)
  const weekMinutes = now.weekMinutes + minutes
  return {
    day: today,
    dayMinutes: now.dayMinutes + minutes,
    week: weekKey(date),
    weekMinutes,
    streak: stats.day === today ? now.streak : now.streak + 1,
    bestSession: Math.max(stats.bestSession, minutes),
    bestWeek: Math.max(stats.bestWeek, weekMinutes),
  }
}
