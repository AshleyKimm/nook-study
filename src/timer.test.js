import { expect, test } from 'vitest'
import { initTimer, timerReducer } from './timer.js'

const MIN = 60_000
const run = (state, ...actions) => actions.reduce(timerReducer, state)
const fresh = () => initTimer({ focus: 25, break: 5 })

test('paused time does not count down', () => {
  const s = run(
    fresh(),
    { type: 'start', now: 0 },
    { type: 'pause', now: 10 * MIN },
    { type: 'tick', now: 60 * MIN },
    { type: 'start', now: 100 * MIN },
    { type: 'tick', now: 101 * MIN },
  )
  expect(s.remainingMs).toEqual(14 * MIN)
})

test('focus finishes into a running break, then waits for the next focus', () => {
  let s = run(fresh(), { type: 'start', now: 0 }, { type: 'tick', now: 25 * MIN })
  expect([s.phase, s.status]).toEqual(['break', 'running'])
  expect(s.finished).toEqual({ id: 1, phase: 'focus', minutes: 25 })
  s = run(s, { type: 'tick', now: 30 * MIN })
  expect([s.phase, s.status, s.finished.phase]).toEqual(['focus', 'idle', 'break'])
  expect(s.remainingMs).toEqual(25 * MIN)
})

test('skipping a break starts focus and does not finish anything', () => {
  let s = run(fresh(), { type: 'start', now: 0 }, { type: 'tick', now: 25 * MIN })
  s = run(s, { type: 'skipBreak', now: 26 * MIN })
  expect([s.phase, s.status, s.finished.id]).toEqual(['focus', 'running', 1])
  expect(s.endAt).toEqual(51 * MIN)
})

test('reset restores the full length without finishing', () => {
  const s = run(fresh(), { type: 'start', now: 0 }, { type: 'tick', now: MIN }, { type: 'reset' })
  expect([s.status, s.remainingMs, s.finished]).toEqual(['idle', 25 * MIN, null])
})

test('pausing after the end completes the phase', () => {
  const s = run(fresh(), { type: 'start', now: 0 }, { type: 'pause', now: 26 * MIN })
  expect([s.phase, s.status, s.finished.id]).toEqual(['break', 'running', 1])
})

test('new lengths apply when idle', () => {
  const s = run(fresh(), { type: 'setLengths', lengths: { focus: 50, break: 10 } })
  expect(s.remainingMs).toEqual(50 * MIN)
})
