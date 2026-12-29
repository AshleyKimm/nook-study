import { rankWeek } from '../friends.js'
import { formatMinutes } from '../format.js'
import { currentStats } from '../stats.js'
import { Avatar } from './Person.jsx'

const days = (n) => (n === 1 ? '1 day' : `${n} days`)

export function Ranking({ me, friends, now }) {
  const date = new Date(now)
  const mine = currentStats(me.stats, date)
  const rows = rankWeek([...friends, { ...me, ranking: me.hidden ? null : me.stats }], date)

  return (
    <div className="scroll">
      <ol className="people" aria-label="Minutes studied this week">
        {rows.map((row) => (
          <li className="person" key={row.uid} data-me={row.uid === me.uid}>
            <span className="place">{row.place}</span>
            <Avatar avatar={row.avatar} />
            <div className="person-text">
              <p>
                <strong>{row.uid === me.uid ? 'You' : row.name}</strong>
              </p>
              {row.streak > 1 && <p className="soft">{row.streak}-day streak</p>}
            </div>
            <span className="minutes-studied">{formatMinutes(row.weekMinutes)}</span>
          </li>
        ))}
      </ol>
      <p className="soft empty">
        {me.hidden && 'You’re hidden from rankings, so only you see your minutes. '}
        Starts fresh every Monday.
      </p>

      <h2>Your bests</h2>
      <dl className="bests">
        <dt>This week</dt>
        <dd>{formatMinutes(mine.weekMinutes)}</dd>
        <dt>Current streak</dt>
        <dd>{days(mine.streak)}</dd>
        <dt>Longest session</dt>
        <dd>{formatMinutes(mine.bestSession)}</dd>
        <dt>Best week</dt>
        <dd>{formatMinutes(mine.bestWeek)}</dd>
      </dl>
    </div>
  )
}
