import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { playChime } from './audio.js'
import { Choice } from './components/Choice.jsx'
import { Profile } from './components/Profile.jsx'
import { Settings } from './components/Settings.jsx'
import { Sidebar } from './components/Sidebar.jsx'
import { Sky } from './components/Sky.jsx'
import { SoundControls } from './components/SoundControls.jsx'
import { Timer } from './components/Timer.jsx'
import { formatClock, formatMinutes } from './format.js'
import { statusOf } from './friends.js'
import { hourFor, skyAtHour, sunTimesOn } from './skyClock.js'
import { disconnectSpotify, spotifyConnected } from './spotify.js'
import { currentStats } from './stats.js'
import { lengthsFor, loadSettings, loadStats, saveSettings } from './storage.js'
import { initTimer, timerReducer } from './timer.js'
import { useSkyHour } from './useSkyHour.js'
import { useSong } from './useSong.js'

const SKY_OPTIONS = [['auto', 'Auto'], ['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']]
const sameMinute = (a, b) => Math.floor(a / 60_000) === Math.floor(b / 60_000)

export default function App({ backend, spotifyNote }) {
  const [settings, setSettings] = useState(loadSettings)
  const [timer, dispatch] = useReducer(timerReducer, settings, (s) => initTimer(lengthsFor(s)))
  const [me, setMe] = useState(null) // null until the backend knows who's here
  const [list, setList] = useState({ friends: [], requests: [] })
  const [now, setNow] = useState(() => new Date())
  const [sidebarOpen, setSidebarOpen] = useState(() => innerWidth > 960)
  const [profileOpen, setProfileOpen] = useState(false)
  const [spotifyOn, setSpotifyOn] = useState(spotifyConnected)
  const { phase, status, finished, startedAt } = timer

  useEffect(() => backend.watchMe(setMe), [backend])
  useEffect(() => backend.watchFriends(setList), [backend])

  /* ---------- Settings ---------- */

  function applySettings(next) {
    setSettings(next)
    saveSettings(next)
    dispatch({ type: 'setLengths', lengths: lengthsFor(next) })
  }

  function update(change) {
    const next = { ...settings, ...change }
    setSettings(next)
    saveSettings(next)
    if (change.length || change.custom) {
      dispatch({ type: 'setLengths', lengths: lengthsFor(next) })
    }
  }

  // Signing in brings the account's settings to this device. After that this
  // device leads, and changes are saved once they settle.
  const uid = me?.uid ?? null
  const synced = useRef({ uid: null, json: '' })
  useEffect(() => {
    if (synced.current.uid === uid) return
    synced.current = { uid, json: JSON.stringify(me?.settings ?? settings) }
    if (me?.settings) applySettings(me.settings)
    setProfileOpen(false)
  }, [uid])
  useEffect(() => {
    if (!uid || synced.current.uid !== uid) return
    const json = JSON.stringify(settings)
    if (json === synced.current.json) return
    const id = setTimeout(() => {
      synced.current.json = json
      backend.saveSettings(settings)
    }, 800)
    return () => clearTimeout(id)
  }, [settings, uid, backend])

  /* ---------- Timer ---------- */

  const send = (type) => dispatch({ type, now: Date.now() })

  // Tick only while running.
  useEffect(() => {
    if (status !== 'running') return
    const worker = new Worker(new URL('./ticker.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = () => dispatch({ type: 'tick', now: Date.now() })
    return () => worker.terminate()
  }, [status])

  const handled = useRef(null)
  useEffect(() => {
    if (!finished || handled.current === finished.id) return
    handled.current = finished.id
    if (!finished.byHand) playChime(finished.phase)
    if (finished.phase === 'focus' && finished.minutes > 0) {
      backend.recordFocus(finished.minutes).catch((error) => console.error(error))
    }
  }, [finished, backend])

  // A reload would lose the session, so ask first.
  const inSession = status !== 'idle'
  const inFocus = phase === 'focus' && inSession
  useEffect(() => {
    if (!inFocus) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [inFocus])

  /* ---------- What friends see ---------- */

  // A paused focus shows as a break, so friends only see "studying" when it's true.
  const presence = !inSession ? 'off' : phase === 'focus' && status === 'running' ? 'focus' : 'break'
  useEffect(() => {
    if (uid) backend.setPresence({ state: presence, since: startedAt ?? Date.now() })
  }, [presence, startedAt, uid, backend])

  const song = useSong(spotifyOn && presence === 'focus')
  const sent = useRef({ uid: null, song: null })
  useEffect(() => {
    const last = sent.current.uid === uid ? sent.current.song : null
    sent.current = { uid, song }
    if (uid && last !== song) backend.setSong(song)
  }, [song, uid, backend])

  /* ---------- Clock and sky ---------- */

  useEffect(() => {
    const id = setInterval(() => setNow((old) => (sameMinute(old, Date.now()) ? old : new Date())), 1000)
    return () => clearInterval(id)
  }, [])

  const showTime = inSession && settings.face === 'clock'
  const phaseName = phase === 'focus' ? 'Focus' : 'Break'
  const title = !inSession
    ? 'Nook'
    : showTime // the point is not to see the countdown, in the tab either
      ? `${phaseName} | Nook`
      : `${formatClock(timer)} ${phaseName} | Nook`
  useEffect(() => {
    document.title = title
  }, [title])

  const day = now.toDateString()
  const sunTimes = useMemo(() => sunTimesOn(new Date(day)), [day])
  const sky = skyAtHour(useSkyHour(hourFor(settings.sky, now, sunTimes)), sunTimes)

  const todayMinutes = currentStats(me?.stats ?? loadStats(), now).dayMinutes
  const studying = list.friends.filter((f) => statusOf(f, Date.now()) === 'focus').length

  return (
    <div className="app" data-sky={sky.sky}>
      <Sky {...sky} />

      <div className="stage">
        <header>
          <h1>Nook</h1>
          <Choice
            label="Sky"
            name="sky"
            options={SKY_OPTIONS}
            value={settings.sky}
            onChange={(value) => update({ sky: value })}
          />
          {!sidebarOpen && (
            <button
              className="small friends-button"
              aria-expanded="false"
              aria-label={`Show friends, ${studying} studying`}
              onClick={() => setSidebarOpen(true)}
            >
              <span className="wide-only">Friends</span> 🟢 {studying}
              {list.requests.length > 0 && <span className="badge">{list.requests.length}</span>}
            </button>
          )}
        </header>

        <main>
          <Timer
            timer={timer}
            todayMinutes={todayMinutes}
            face={settings.face}
            now={now}
            send={send}
            onFace={(face) => update({ face })}
          />
          <div className="lengths">
            {!inSession && phase === 'focus' && (
              <Settings length={settings.length} custom={settings.custom} onChange={update} />
            )}
          </div>
        </main>

        <footer>
          <SoundControls sound={settings.sound} volume={settings.volume} onChange={update} />
          <p className="today">
            {todayMinutes ? `${formatMinutes(todayMinutes)} studied today` : 'Nothing studied yet today'}
          </p>
        </footer>
      </div>

      {sidebarOpen && (
        <Sidebar
          backend={backend}
          me={me}
          list={list}
          status={presence}
          song={song}
          spotifyNote={spotifyNote}
          onProfile={() => setProfileOpen(true)}
          onClose={() => setSidebarOpen(false)}
        />
      )}
      {profileOpen && me?.signedIn && (
        <Profile
          backend={backend}
          me={me}
          spotifyOn={spotifyOn}
          onSpotifyOff={() => {
            disconnectSpotify()
            setSpotifyOn(false)
          }}
          inSession={inSession}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  )
}
