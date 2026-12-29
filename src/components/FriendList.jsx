import { useState } from 'react'
import { STATUS, showCode, sortFriends } from '../friends.js'
import { formatMinutes } from '../format.js'
import { Avatar, Listening } from './Person.jsx'

function Friend({ friend, now, onRemove }) {
  const { status, name, avatar, studying, song, vibe, since } = friend
  const active = status !== 'off'
  const minutes = Math.max(0, Math.floor((now - since) / 60_000))
  return (
    <li className="person" data-status={status}>
      <Avatar avatar={avatar} status={status} />
      <div className="person-text">
        <p>
          <strong>{name}</strong>{' '}
          <span className="soft">
            {STATUS[status].label.toLowerCase()}
            {active && minutes > 0 && ` for ${formatMinutes(minutes)}`}
          </span>
        </p>
        {active && studying && <p>{studying}</p>}
        {active && <Listening song={song} vibe={vibe} />}
      </div>
      <button
        className="remove"
        aria-label={`Remove ${name}`}
        title={`Remove ${name}`}
        onClick={() => confirm(`Remove ${name} from your friends?`) && onRemove(friend.uid)}
      >
        ×
      </button>
    </li>
  )
}

export function FriendList({ backend, me, list, now }) {
  const [code, setCode] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const friends = sortFriends(list.friends, now)

  async function attempt(work) {
    setBusy(true)
    setNote('')
    try {
      setNote((await work()) ?? '')
      return true
    } catch (error) {
      setNote(error.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function add(event) {
    event.preventDefault()
    if (await attempt(() => backend.sendRequest(code))) setCode('')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(showCode(me.code))
      setNote('Code copied. Send it to a friend.')
    } catch {
      setNote('Couldn’t copy. Select the code and copy it yourself.')
    }
  }

  return (
    <>
      <div className="scroll">
        {list.requests.map((person) => (
          <div className="person request" key={person.uid}>
            <Avatar avatar={person.avatar} />
            <div className="person-text">
              <p>
                <strong>{person.name}</strong> wants to be friends
              </p>
              <div className="request-buttons">
                <button className="small solid" disabled={busy} onClick={() => attempt(() => backend.acceptRequest(person.uid))}>
                  Accept
                </button>
                <button className="small" disabled={busy} onClick={() => attempt(() => backend.declineRequest(person.uid))}>
                  Decline
                </button>
              </div>
            </div>
          </div>
        ))}
        {friends.length ? (
          <ul className="people" aria-label="Friends">
            {friends.map((friend) => (
              <Friend
                key={friend.uid}
                friend={friend}
                now={now}
                onRemove={(uid) => attempt(() => backend.removeFriend(uid))}
              />
            ))}
          </ul>
        ) : (
          <p className="soft empty">No friends here yet. Send someone your code, or enter theirs below.</p>
        )}
      </div>

      <form className="add" onSubmit={add}>
        <p>
          Your code: <strong className="code">{showCode(me.code)}</strong>{' '}
          <button type="button" className="small" onClick={copy}>
            Copy
          </button>
        </p>
        <div className="row">
          <label className="field">
            <span className="visually-hidden">Friend’s code</span>
            <input
              type="text"
              placeholder="Friend’s code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck="false"
              maxLength="12"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </label>
          <button className="small solid" disabled={busy}>
            Add
          </button>
        </div>
        <p className="note" role="status">{note}</p>
      </form>
    </>
  )
}
