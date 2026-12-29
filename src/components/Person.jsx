import { STATUS } from '../friends.js'

export function Avatar({ avatar, status }) {
  return (
    <span className="avatar" aria-hidden="true">
      {avatar}
      {status && <span className="avatar-status">{STATUS[status].icon}</span>}
    </span>
  )
}

export function Listening({ song, vibe }) {
  if (song) {
    return (
      <p className="listening">
        🎧 listening to{' '}
        <a href={song.url} target="_blank" rel="noreferrer" title="Open on Spotify">
          <em>{song.title}</em> · {song.artist}
        </a>{' '}
        on Spotify
      </p>
    )
  }
  return vibe ? <p className="listening">🎧 {vibe}</p> : null
}
