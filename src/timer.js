// Pure timer logic. Time comes in through actions, and a running phase is tied
// to a wall-clock end time, so slow or throttled ticks never make it drift.

const MINUTE = 60_000

const lengthOf = (lengths, phase) => lengths[phase] * MINUTE

export function initTimer(lengths) {
  return {
    lengths, // minutes: { focus, break }
    phase: 'focus', // 'focus' | 'break'
    status: 'idle', // 'idle' | 'running' | 'paused'
    durationMs: lengthOf(lengths, 'focus'),
    remainingMs: lengthOf(lengths, 'focus'),
    endAt: null,
    finished: null, // the last phase that ran to its end: { id, phase, minutes }
  }
}

function enter(state, phase, now) {
  const durationMs = lengthOf(state.lengths, phase)
  const running = now !== undefined
  return {
    ...state,
    phase,
    status: running ? 'running' : 'idle',
    durationMs,
    remainingMs: durationMs,
    endAt: running ? now + durationMs : null,
  }
}

function tick(state, now) {
  if (state.status !== 'running') return state
  if (now < state.endAt) return { ...state, remainingMs: state.endAt - now }

  const finished = {
    id: (state.finished?.id ?? 0) + 1,
    phase: state.phase,
    minutes: state.durationMs / MINUTE,
  }
  // Breaks start by themselves. Focus waits for you, so time spent away from
  // the desk is never counted as studying.
  return state.phase === 'focus'
    ? { ...enter(state, 'break', now), finished }
    : { ...enter(state, 'focus'), finished }
}

export function timerReducer(state, action) {
  switch (action.type) {
    case 'start':
      if (state.status === 'running') return state
      return { ...state, status: 'running', endAt: action.now + state.remainingMs }
    case 'pause': {
      const next = tick(state, action.now)
      // If the phase ended just before the click, let it end instead.
      if (next.status !== 'running' || next.phase !== state.phase) return next
      return { ...next, status: 'paused', endAt: null }
    }
    case 'reset':
      return enter(state, state.phase)
    case 'skipBreak':
      return state.phase === 'break' ? enter(state, 'focus', action.now) : state
    case 'setLengths': {
      const next = { ...state, lengths: action.lengths }
      return state.status === 'idle' ? enter(next, state.phase) : next
    }
    case 'tick':
      return tick(state, action.now)
    default:
      return state
  }
}
