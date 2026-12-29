import { expect, test } from 'vitest'
import { EMPTY_STATS, addSession, currentStats, weekKey } from './stats.js'

const at = (text) => new Date(`${text}T12:00:00`)
const study = (...sessions) =>
  sessions.reduce((stats, [day, minutes]) => addSession(stats, minutes, at(day)), EMPTY_STATS)

test('weeks start on Monday, also across a new year', () => {
  expect(weekKey(at('2026-12-28'))).toBe('2026-12-28') // a Monday
  expect(weekKey(at('2027-01-03'))).toBe('2026-12-28') // the Sunday after
  expect(weekKey(at('2027-01-04'))).toBe('2027-01-04')
})

test('minutes add up by day and by week', () => {
  const s = study(['2026-12-28', 25], ['2026-12-28', 50], ['2026-12-29', 25])
  expect([s.dayMinutes, s.weekMinutes, s.bestSession]).toEqual([25, 100, 50])
})

test('the week resets on Monday but the best week stays', () => {
  const s = study(['2026-12-26', 90], ['2026-12-28', 25])
  expect([s.weekMinutes, s.bestWeek]).toEqual([25, 90])
  expect(currentStats(s, at('2027-01-04')).weekMinutes).toBe(0)
})

test('a streak grows once a day, survives until tomorrow, and breaks after a missed day', () => {
  const s = study(['2026-12-30', 25], ['2026-12-31', 25], ['2026-12-31', 25], ['2027-01-01', 25])
  expect(s.streak).toBe(3)
  expect(currentStats(s, at('2027-01-02')).streak).toBe(3)
  expect(currentStats(s, at('2027-01-03')).streak).toBe(0)
  expect(addSession(s, 25, at('2027-01-03')).streak).toBe(1)
})
