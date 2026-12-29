import { currentStats } from './stats.js'

// Someone whose app hasn't checked in for this long has closed it or lost
// their connection. The app checks in once a minute during a session.
export const CHECK_IN_MS = 60_000
const STALE_MS = 2.5 * CHECK_IN_MS

export const STATUS = {
  focus: { icon: '🟢', label: 'Studying' },
  break: { icon: '🌙', label: 'On break' },
  off: { icon: '⚪', label: 'Offline' },
}

export function statusOf({ state, seenAt }, now) {
  return STATUS[state] && now - seenAt < STALE_MS ? state : 'off'
}

const ORDER = ['focus', 'break', 'off']

export function sortFriends(friends, now) {
  return friends
    .map((friend) => ({ ...friend, status: statusOf(friend, now) }))
    .sort(
      (a, b) =>
        ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.name.localeCompare(b.name),
    )
}

// This week's ranking. Hidden people have no ranking and are left out. Equal
// minutes share a place.
export function rankWeek(people, date) {
  const rows = people
    .filter((person) => person.ranking)
    .map((person) => {
      const { weekMinutes, streak } = currentStats(person.ranking, date)
      return { ...person, weekMinutes, streak }
    })
    .sort((a, b) => b.weekMinutes - a.weekMinutes || a.name.localeCompare(b.name))
  return rows.map((row) => ({
    ...row,
    place: rows.findIndex((other) => other.weekMinutes === row.weekMinutes) + 1,
  }))
}

// Friend codes: 8 characters with no look-alikes (0/O, 1/I/L), shown as ABCD-2345.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function makeCode() {
  let code = ''
  while (code.length < 8) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1))
    // Skip the few values that would make some letters likelier than others.
    if (byte < 256 - (256 % LETTERS.length)) code += LETTERS[byte % LETTERS.length]
  }
  return code
}

export const cleanCode = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '')
export const showCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`
