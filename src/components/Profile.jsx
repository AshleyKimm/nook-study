import { useEffect, useRef, useState } from 'react'
import { connectSpotify, spotifyAvailable } from '../spotify.js'
import { TextField } from './TextField.jsx'

const AVATARS = ['🦊', '🐰', '🐻', '🐱', '🐸', '🦉', '🐼', '🐨', '🐧', '🦔', '🌻', '🍵']

export function Profile({ backend, me, spotifyOn, onSpotifyOff, inSession, onClose }) {
  const dialog = useRef(null)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  useEffect(() => dialog.current.showModal(), [])

  async function attempt(work) {
    setError('')
    try {
      await work()
    } catch (e) {
      setError(e.message)
    }
  }
  const save = (changes) => attempt(() => backend.saveProfile(changes))

  function remove(event) {
    event.preventDefault()
    const password = new FormData(event.currentTarget).get('password')
    attempt(() => backend.deleteAccount(password ?? undefined))
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="profile-title"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <div className="dialog-body">
        <div className="row spread">
          <h2 id="profile-title">Your profile</h2>
          <button className="small" onClick={() => dialog.current.close()}>
            Done
          </button>
        </div>

        <TextField label="Name" showLabel required maxLength="30" value={me.name} onSave={(name) => save({ name })} />

        <fieldset className="avatars">
          <legend>Picture</legend>
          {AVATARS.map((avatar) => (
            <label key={avatar}>
              <input type="radio" name="avatar" checked={me.avatar === avatar} onChange={() => save({ avatar })} />
              <span>{avatar}</span>
            </label>
          ))}
        </fieldset>

        <label className="check">
          <input
            type="checkbox"
            checked={me.hidden}
            onChange={(e) => attempt(() => backend.setHidden(e.target.checked))}
          />
          Hide me from weekly rankings
        </label>

        <section>
          <h3>Spotify</h3>
          {!spotifyAvailable ? (
            <p className="soft">Connecting Spotify isn’t set up yet. You can type what you’re listening to under your name instead.</p>
          ) : spotifyOn ? (
            <>
              <p className="soft">Connected. Friends see the song you’re playing while you study.</p>
              <button className="small" onClick={onSpotifyOff}>
                Disconnect Spotify
              </button>
            </>
          ) : (
            <>
              <p className="soft">
                {inSession
                  ? 'Finish or reset your session first: connecting leaves this page for a moment.'
                  : 'Show friends the song you’re playing while you study.'}
              </p>
              <button className="small solid" disabled={inSession} onClick={connectSpotify}>
                Connect Spotify
              </button>
            </>
          )}
        </section>

        {backend.mode === 'demo' ? (
          <p className="soft">This is the demo: your changes stay in this browser and the friends are made up.</p>
        ) : (
          <section>
            <h3>Account</h3>
            {deleting ? (
              <form onSubmit={remove}>
                <p>This deletes your profile, minutes and friends for good.</p>
                {backend.usesPassword() && (
                  <label className="field">
                    Your password
                    <input name="password" type="password" autoComplete="current-password" required />
                  </label>
                )}
                <div className="row">
                  <button className="small danger">Delete my account</button>
                  <button type="button" className="small" onClick={() => setDeleting(false)}>
                    Keep it
                  </button>
                </div>
              </form>
            ) : (
              <div className="row">
                <button className="small" onClick={() => attempt(backend.signOut)}>
                  Sign out
                </button>
                <button className="small" onClick={() => setDeleting(true)}>
                  Delete account
                </button>
              </div>
            )}
          </section>
        )}
        <p className="note" role="alert">{error}</p>
      </div>
    </dialog>
  )
}
