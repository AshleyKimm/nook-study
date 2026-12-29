import { formatClock, formatMinutes, formatTime } from '../format.js'

export function Timer({ timer, todayMinutes, face, now, send, onFace }) {
  const { phase, status, finished, durationMs } = timer
  const stopwatch = !durationMs
  const phaseName = phase === 'focus' ? 'Focus' : 'Break'
  const inSession = status !== 'idle'
  const showTime = inSession && face === 'clock'
  const digits = showTime ? formatTime(now) : formatClock(timer)
  const mainLabel = {
    idle: `Start ${phaseName.toLowerCase()}`,
    running: 'Pause',
    paused: 'Resume',
  }[status]

  let message = ''
  if (finished?.phase === 'focus' && (phase === 'break' || !inSession)) {
    message = finished.minutes
      ? `You focused for ${formatMinutes(finished.minutes)}. That makes ${formatMinutes(todayMinutes)} today.`
      : 'That was under a minute, so it isn’t counted.'
  } else if (finished?.phase === 'break' && !inSession) {
    message = 'Break’s over. Start when you’re ready.'
  }

  return (
    <>
      <p className="phase">{status === 'paused' ? `${phaseName}, paused` : phaseName}</p>
      <div
        className="clock"
        role={showTime ? undefined : 'timer'}
        style={{ '--chars': digits.length }}
       
      >
        {digits}
      </div>
      <p className="message" role="status">{message}</p>

      <div className="controls">
        <button className="primary" onClick={() => send(status === 'running' ? 'pause' : 'start')}>
          {mainLabel}
        </button>
        {inSession && stopwatch && <button onClick={() => send('finish')}>Finish</button>}
        {inSession && <button onClick={() => send('reset')}>Reset</button>}
        {phase === 'break' && <button onClick={() => send('skipBreak')}>Skip break</button>}
      </div>
      {inSession && (
        <button className="small face" onClick={() => onFace(showTime ? 'timer' : 'clock')}>
          {!showTime ? 'Show current time' : stopwatch ? 'Show stopwatch' : 'Show time left'}
        </button>
      )}
    </>
  )
}
