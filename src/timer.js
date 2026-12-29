// Pure timer logic. Time comes in through actions, and a running phase is tied
// to the wall-clock moment it started, so slow or throttled ticks never make it
// drift. A phase with no duration is a stopwatch: it counts up until finished.

const MINUTE = 60_000

export const STOPWATCH = { focus: null, break: null }

const durationOf = (lengths, phase) => (lengths[phase] ? lengths[phase] * MINUTE : null)

export function initTimer(lengths) {
  return {
    lengths, // minutes: { focus, break }, or STOPWATCH
    phase: 'focus', // 'focus' | 'break'
    status: 'idle', // 'idle' | 'running' | 'paused'
    durationMs: durationOf(lengths, 'focus'), // null for the stopwatch
    elapsedMs: 0,
    startedAt: null, // while running: when it would have started without pauses
    finished: null, // the last completed phase: { id, phase, minutes, byHand }
  }
}

function enter(state, phase, now) {
  return {
    ...state,
    phase,
    status: now === undefined ? 'idle' : 'running',
    durationMs: durationOf(state.lengths, phase),
    elapsedMs: 0,
    startedAt: now ?? null,
  }
}

function complete(state, minutes, byHand) {
  return { id: (state.finished?.id ?? 0) + 1, phase: state.phase, minutes, byHand }
}

function tick(state, now) {
  if (state.status !== 'running') return state
  const elapsedMs = Math.max(0, now - state.startedAt)
  if (!state.durationMs || elapsedMs < state.durationMs) return { ...state, elapsedMs }

  const finished = complete(state, state.durationMs / MINUTE, false)
  // Breaks start by themselves. Focus waits for you, so time spent away from
  // the desk is never counted as studying.
  return state.phase === 'focus' && state.lengths.break
    ? { ...enter(state, 'break', now), finished }
    : { ...enter(state, 'focus'), finished }
}

export function timerReducer(state, action) {
  switch (action.type) {
    case 'start':
      if (state.status === 'running') return state
      return { ...state, status: 'running', startedAt: action.now - state.elapsedMs }
    case 'pause': {
      const next = tick(state, action.now)
      // If the phase ended just before the click, let it end instead.
      if (next.status !== 'running' || next.phase !== state.phase) return next
      return { ...next, status: 'paused', startedAt: null }
    }
    case 'finish': {
      if (state.durationMs || state.status === 'idle') return state
      const { elapsedMs } = tick(state, action.now)
      const finished = complete(state, Math.floor(elapsedMs / MINUTE), true)
      return { ...enter(state, 'focus'), finished }
    }
    case 'reset':
      return enter(state, state.phase)
    case 'skipBreak':
      return state.phase === 'break' ? enter(state, 'focus', action.now) : state
    case 'setLengths': {
      const next = { ...state, lengths: action.lengths }
      if (state.status !== 'idle') return next
      return enter(next, action.lengths.break ? state.phase : 'focus')
    }
    case 'tick':
      return tick(state, action.now)
    default:
      return state
  }
}
