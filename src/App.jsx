import { useEffect, useReducer, useRef, useState } from 'react'
import { playChime } from './audio.js'
import { Choice } from './components/Choice.jsx'
import { Settings } from './components/Settings.jsx'
import { Sky, skyForHour } from './components/Sky.jsx'
import { SoundControls } from './components/SoundControls.jsx'
import { Timer } from './components/Timer.jsx'
import { formatClock, formatMinutes } from './format.js'
import { addToToday, lengthsFor, loadSettings, loadToday, saveSettings } from './storage.js'
import { initTimer, timerReducer } from './timer.js'

const SKY_OPTIONS = [['auto', 'Auto'], ['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']]

export default function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [timer, dispatch] = useReducer(timerReducer, settings, (s) => initTimer(lengthsFor(s)))
  const [today, setToday] = useState(loadToday)
  const [hour, setHour] = useState(() => new Date().getHours())
  const { phase, status, finished } = timer

  function update(change) {
    const next = { ...settings, ...change }
    setSettings(next)
    saveSettings(next)
    if (change.length || change.custom) {
      dispatch({ type: 'setLengths', lengths: lengthsFor(next) })
    }
  }

  const send = (type) => dispatch({ type, now: Date.now() })

  // Tick only while running.
  useEffect(() => {
    if (status !== 'running') return
    const worker = new Worker(new URL('./ticker.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = () => dispatch({ type: 'tick', now: Date.now() })
    return () => worker.terminate()
  }, [status])

  // A phase ran to its end.
  const handled = useRef(null)
  useEffect(() => {
    if (!finished || handled.current === finished.id) return
    handled.current = finished.id
    playChime(finished.phase)
    if (finished.phase === 'focus') setToday(addToToday(finished.minutes))
  }, [finished])

  // Follow the clock: the automatic sky, and a fresh count after midnight.
  useEffect(() => {
    const id = setInterval(() => {
      setHour(new Date().getHours())
      setToday(loadToday())
    }, 30_000)
    return () => clearInterval(id)
  }, [])

  // A reload would lose the session, so ask first.
  const inFocus = phase === 'focus' && status !== 'idle'
  useEffect(() => {
    if (!inFocus) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [inFocus])

  const title =
    status === 'idle'
      ? 'Nook'
      : `${formatClock(timer.remainingMs)} ${phase === 'focus' ? 'Focus' : 'Break'} | Nook`
  useEffect(() => {
    document.title = title
  }, [title])

  const sky = settings.sky === 'auto' ? skyForHour(hour) : settings.sky

  return (
    <div className="app" data-sky={sky}>
      <Sky sky={sky} progress={1 - timer.remainingMs / timer.durationMs} />

      <header>
        <h1>Nook</h1>
        <Choice
          label="Sky"
          name="sky"
          options={SKY_OPTIONS}
          value={settings.sky}
          onChange={(value) => update({ sky: value })}
        />
      </header>

      <main>
        <Timer timer={timer} todayMinutes={today.minutes} send={send} />
        <div className="lengths">
          {status === 'idle' && (
            <Settings length={settings.length} custom={settings.custom} onChange={update} />
          )}
        </div>
      </main>

      <footer>
        <SoundControls sound={settings.sound} volume={settings.volume} onChange={update} />
        <p className="today">
          {today.minutes ? `${formatMinutes(today.minutes)} studied today` : 'Nothing studied yet today'}
        </p>
      </footer>
    </div>
  )
}
