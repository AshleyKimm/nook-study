import { expect, test } from 'vitest'
import { STOPWATCH, initTimer, timerReducer } from './timer.js'

const MIN = 60_000
const run = (state, ...actions) => actions.reduce(timerReducer, state)
const fresh = () => initTimer({ focus: 25, break: 5 })

test('paused time does not count', () => {
  const s = run(
    fresh(),
    { type: 'start', now: 0 },
    { type: 'pause', now: 10 * MIN },
    { type: 'tick', now: 60 * MIN },
    { type: 'start', now: 100 * MIN },
    { type: 'tick', now: 101 * MIN },
  )
  expect(s.elapsedMs).toBe(11 * MIN)
})

test('focus finishes into a running break, then waits for the next focus', () => {
  let s = run(fresh(), { type: 'start', now: 0 }, { type: 'tick', now: 25 * MIN })
  expect([s.phase, s.status]).toEqual(['break', 'running'])
  expect(s.finished).toEqual({ id: 1, phase: 'focus', minutes: 25, byHand: false })
  s = run(s, { type: 'tick', now: 30 * MIN })
  expect([s.phase, s.status, s.finished.phase]).toEqual(['focus', 'idle', 'break'])
  expect(s.elapsedMs).toBe(0)
})

test('skipping a break starts focus and does not finish anything', () => {
  let s = run(fresh(), { type: 'start', now: 0 }, { type: 'tick', now: 25 * MIN })
  s = run(s, { type: 'skipBreak', now: 26 * MIN })
  expect([s.phase, s.status, s.finished.id]).toEqual(['focus', 'running', 1])
  expect(s.startedAt).toBe(26 * MIN)
})

test('reset starts the phase over without finishing', () => {
  const s = run(fresh(), { type: 'start', now: 0 }, { type: 'tick', now: MIN }, { type: 'reset' })
  expect([s.status, s.elapsedMs, s.finished]).toEqual(['idle', 0, null])
})

test('pausing after the end completes the phase', () => {
  const s = run(fresh(), { type: 'start', now: 0 }, { type: 'pause', now: 26 * MIN })
  expect([s.phase, s.status, s.finished.id]).toEqual(['break', 'running', 1])
})

test('new lengths apply when idle, and wait when running', () => {
  const change = { type: 'setLengths', lengths: { focus: 50, break: 10 } }
  expect(run(fresh(), change).durationMs).toBe(50 * MIN)
  expect(run(fresh(), { type: 'start', now: 0 }, change).durationMs).toBe(25 * MIN)
})

test('the stopwatch runs until finished and counts whole, unpaused minutes', () => {
  let s = run(initTimer(STOPWATCH), { type: 'start', now: 0 }, { type: 'tick', now: 200 * MIN })
  expect([s.status, s.elapsedMs]).toEqual(['running', 200 * MIN])
  s = run(s, { type: 'pause', now: 201 * MIN }, { type: 'finish', now: 300 * MIN })
  expect(s.finished).toEqual({ id: 1, phase: 'focus', minutes: 201, byHand: true })
  expect([s.phase, s.status, s.elapsedMs]).toEqual(['focus', 'idle', 0])
})

test('a countdown cannot be finished by hand', () => {
  const s = run(fresh(), { type: 'start', now: 0 })
  expect(run(s, { type: 'finish', now: MIN })).toBe(s)
})
