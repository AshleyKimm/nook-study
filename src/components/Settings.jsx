import { LIMITS } from '../storage.js'
import { Choice } from './Choice.jsx'
import { MinutesInput } from './MinutesInput.jsx'

const LENGTHS = [['short', '25 / 5'], ['long', '50 / 10'], ['custom', 'Custom'], ['stopwatch', 'Stopwatch']]

export function Settings({ length, custom, onChange }) {
  return (
    <>
      <Choice
        label="Timer"
        name="length"
        options={LENGTHS}
        value={length}
        onChange={(value) => onChange({ length: value })}
      />
      {length === 'custom' && (
        <div className="custom">
          {['focus', 'break'].map((phase) => (
            <MinutesInput
              key={phase}
              label={phase === 'focus' ? 'Focus' : 'Break'}
              max={LIMITS[phase]}
              value={custom[phase]}
              onChange={(minutes) => onChange({ custom: { ...custom, [phase]: minutes } })}
            />
          ))}
        </div>
      )}
    </>
  )
}
