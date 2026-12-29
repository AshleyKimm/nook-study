import { useState } from 'react'
import { clampMinutes } from '../storage.js'

// Keeps a draft while typing, so the field can be empty for a moment.
export function MinutesInput({ label, value, max, onChange }) {
  const [draft, setDraft] = useState(null)

  function change(text) {
    setDraft(text)
    const minutes = Number(text)
    if (Number.isInteger(minutes) && minutes >= 1 && minutes <= max) onChange(minutes)
  }

  function finish() {
    if (draft) onChange(clampMinutes(draft, max))
    setDraft(null)
  }

  return (
    <label className="minutes">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min="1"
        max={max}
        value={draft ?? value}
        onChange={(e) => change(e.target.value)}
        onBlur={finish}
      />
      min
    </label>
  )
}
