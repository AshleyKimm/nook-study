import { useEffect, useState } from 'react'
import { currentSong } from './spotify.js'

const EVERY_SECONDS = 20

// What's playing on Spotify, checked only while `active`.
export function useSong(active) {
  const [song, setSong] = useState(null)

  useEffect(() => {
    if (!active) return
    let timeout
    let stopped = false
    async function check() {
      let wait
      try {
        const result = await currentSong()
        if (stopped) return
        wait = result.wait
        // Keep the same object for the same song, so nothing is sent twice.
        setSong((old) => (old?.url === result.song?.url ? old : result.song))
      } catch (error) {
        console.error(error)
      }
      if (!stopped) timeout = setTimeout(check, (wait ?? EVERY_SECONDS) * 1000)
    }
    check()
    return () => {
      stopped = true
      clearTimeout(timeout)
      setSong(null)
    }
  }, [active])

  return song
}
