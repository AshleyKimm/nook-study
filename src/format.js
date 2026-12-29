// Time left, rounded up so it starts at 25:00, or time so far on a stopwatch.
export function formatClock({ durationMs, elapsedMs }) {
  const seconds = durationMs ? Math.ceil((durationMs - elapsedMs) / 1000) : Math.floor(elapsedMs / 1000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`
}

// The current time the way this device writes it, 24-hour or not, but without
// AM/PM so the digits can stay big.
export function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
    .formatToParts(date)
    .filter((part) => part.type !== 'dayPeriod')
    .map((part) => part.value)
    .join('')
    .trim()
}

export function formatMinutes(total) {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (!hours) return `${minutes} min`
  return minutes ? `${hours} h ${minutes} min` : `${hours} h`
}
