import { formatClock, formatMinutes } from '../format.js'

export function Timer({ timer, todayMinutes, send }) {
  const { phase, status, finished, remainingMs } = timer
  const phaseName = phase === 'focus' ? 'Focus' : 'Break'
  const clock = formatClock(remainingMs)
  const mainLabel = {
    idle: `Start ${phaseName.toLowerCase()}`,
    running: 'Pause',
    paused: 'Resume',
  }[status]

  let message = ''
  if (phase === 'break' && finished?.phase === 'focus') {
    message = `You focused for ${formatMinutes(finished.minutes)}. That makes ${formatMinutes(todayMinutes)} today.`
  } else if (phase === 'focus' && status === 'idle' && finished?.phase === 'break') {
    message = 'Break’s over. Start when you’re ready.'
  }

  return (
    <>
      <p className="phase">{status === 'paused' ? `${phaseName}, paused` : phaseName}</p>
      <div className="clock" role="timer" style={{ '--chars': clock.length }}>
        {clock}
      </div>
      <p className="message" role="status">{message}</p>

      <div className="controls">
        <button className="primary" onClick={() => send(status === 'running' ? 'pause' : 'start')}>
          {mainLabel}
        </button>
        {status !== 'idle' && <button onClick={() => send('reset')}>Reset</button>}
        {phase === 'break' && <button onClick={() => send('skipBreak')}>Skip break</button>}
      </div>
    </>
  )
}
