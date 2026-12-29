import { useEffect } from 'react'
import { setAmbient, setAmbientVolume, unlockAudio } from '../audio.js'
import { Choice } from './Choice.jsx'

const SOUNDS = [['off', 'No sound'], ['rain', 'Rain'], ['cafe', 'Café']]

export function SoundControls({ sound, volume, onChange }) {
  // Browsers only allow sound after a click or key press, so a sound
  // remembered from last time comes in at the first one.
  useEffect(() => {
    const apply = () => {
      unlockAudio()
      setAmbientVolume(volume)
      setAmbient(sound)
    }
    if (navigator.userActivation?.hasBeenActive) apply()
    window.addEventListener('pointerup', apply)
    window.addEventListener('keydown', apply)
    return () => {
      window.removeEventListener('pointerup', apply)
      window.removeEventListener('keydown', apply)
    }
  }, [sound, volume])

  return (
    <div className="sound">
      <Choice
        label="Background sound"
        name="sound"
        options={SOUNDS}
        value={sound}
        onChange={(value) => onChange({ sound: value })}
      />
      {sound !== 'off' && (
        <input
          type="range"
          aria-label="Volume"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => onChange({ volume: Number(e.target.value) })}
        />
      )}
    </div>
  )
}
