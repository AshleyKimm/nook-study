import { useState } from 'react'

// Saves when you press Enter or leave the field, not on every key.
export function TextField({ label, value, onSave, showLabel = false, ...input }) {
  const [draft, setDraft] = useState(null)

  function finish() {
    const text = draft?.trim()
    if (draft !== null && text !== value && (text || !input.required)) onSave(text)
    setDraft(null)
  }

  return (
    <label className="field">
      <span className={showLabel ? undefined : 'visually-hidden'}>{label}</span>
      <input
        type="text"
        autoComplete="off"
        {...input}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  )
}
