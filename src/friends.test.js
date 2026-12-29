import { expect, test } from 'vitest'
import { cleanCode, makeCode, rankWeek, showCode, sortFriends, statusOf } from './friends.js'

test('someone who stops checking in counts as offline', () => {
  const friend = { state: 'focus', seenAt: 0 }
  expect(statusOf(friend, 60_000)).toBe('focus')
  expect(statusOf(friend, 200_000)).toBe('off')
})

test('friends are sorted studying, on break, offline, then by name', () => {
  const friends = [
    { name: 'Ann', state: 'off', seenAt: 0 },
    { name: 'Cy', state: 'focus', seenAt: 0 },
    { name: 'Di', state: 'break', seenAt: 0 },
    { name: 'Bo', state: 'focus', seenAt: 0 },
  ]
  expect(sortFriends(friends, 1).map((f) => f.name)).toEqual(['Bo', 'Cy', 'Di', 'Ann'])
})

test('the ranking skips hidden people, ignores old weeks and shares places', () => {
  const week = '2026-12-28'
  const person = (name, ranking) => ({ name, ranking })
  const rows = rankWeek(
    [
      person('Ann', { week, weekMinutes: 50, day: week, streak: 2 }),
      person('Bo', null),
      person('Cy', { week: '2026-12-21', weekMinutes: 900, day: '2026-12-21', streak: 9 }),
      person('Di', { week, weekMinutes: 50, day: week, streak: 1 }),
    ],
    new Date('2026-12-29T12:00:00'),
  )
  expect(rows.map((r) => [r.place, r.name, r.weekMinutes, r.streak])).toEqual([
    [1, 'Ann', 50, 2],
    [1, 'Di', 50, 1],
    [3, 'Cy', 0, 0],
  ])
})

test('friend codes survive being typed back in', () => {
  const code = makeCode()
  expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/)
  expect(cleanCode(` ${showCode(code).toLowerCase()} `)).toBe(code)
})
