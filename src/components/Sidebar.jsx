import { useEffect, useState } from 'react'
import { STATUS } from '../friends.js'
import { Choice } from './Choice.jsx'
import { FriendList } from './FriendList.jsx'
import { Avatar, Listening } from './Person.jsx'
import { Ranking } from './Ranking.jsx'
import { SignIn } from './SignIn.jsx'
import { TextField } from './TextField.jsx'

const TABS = [['friends', 'Friends'], ['week', 'This week']]

export function Sidebar({ backend, me, list, status, song, spotifyNote, onProfile, onClose }) {
  const [tab, setTab] = useState('friends')
  const [now, setNow] = useState(() => Date.now())
  // "for 12 min" and who's still online depend on the time.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10_000)
    return () => clearInterval(id)
  }, [])
  // New data can be newer than the last tick.
  useEffect(() => setNow(Date.now()), [list])

  const saveProfile = (changes) => backend.saveProfile(changes).catch((error) => console.error(error))

  return (
    <aside id="friends" aria-label="Friends">
      <div className="row spread">
        {me?.signedIn ? (
          <Choice label="Show" name="tab" options={TABS} value={tab} onChange={setTab} />
        ) : (
          <span />
        )}
        <button className="small close" onClick={onClose}>
          Hide
        </button>
      </div>

      {backend.mode === 'demo' && <p className="demo">Demo with sample friends</p>}
      {!me && <p className="soft empty">Loading…</p>}
      {me && !me.signedIn && <SignIn backend={backend} problem={me.error} />}
      {me?.signedIn && (
        <>
          {tab === 'friends' ? (
            <FriendList backend={backend} me={me} list={list} now={now} />
          ) : (
            <Ranking me={me} friends={list.friends} now={now} />
          )}
          <section className="me" aria-label="You">
            <button className="me-button" onClick={onProfile} title="Edit your profile">
              <Avatar avatar={me.avatar} status={status} />
              <span>
                <strong>{me.name}</strong> <span className="soft">{status === 'off' ? 'not studying' : STATUS[status].label.toLowerCase()}</span>
              </span>
              <span className="soft">Edit</span>
            </button>
            <TextField
              label="What you’re working on"
              placeholder="What are you working on?"
              maxLength="80"
              value={me.studying}
              onSave={(studying) => saveProfile({ studying })}
            />
            {song ? (
              <Listening song={song} />
            ) : (
              <TextField
                label="What you’re listening to"
                placeholder="🎧 What are you listening to?"
                maxLength="80"
                value={me.vibe}
                onSave={(vibe) => saveProfile({ vibe })}
              />
            )}
            {spotifyNote && <p className="note" role="status">{spotifyNote}</p>}
          </section>
        </>
      )}
    </aside>
  )
}
