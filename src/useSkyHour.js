import { useEffect, useRef, useState } from 'react'
import { hoursBetween } from './skyClock.js'

const TRAVEL_MS = 2600

// Follows the target hour. When it jumps, because another sky was picked, time
// runs there like a time-lapse so the sun and moon travel along their paths.
export function useSkyHour(target) {
  const [hour, setHour] = useState(target)
  const current = useRef(target)

  useEffect(() => {
    const from = current.current
    const distance = hoursBetween(from, target)
    const show = (value) => {
      current.current = value
      setHour(value)
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still || Math.abs(distance) < 0.1) {
      show(target)
      return
    }
    let frame
    let start
    const step = (now) => {
      start ??= now
      const t = Math.min(1, (now - start) / TRAVEL_MS)
      const eased = t * t * (3 - 2 * t)
      show(t === 1 ? target : (from + distance * eased + 24) % 24)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return hour
}
