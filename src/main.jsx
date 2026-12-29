import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/m-plus-rounded-1c/latin-300.css'
import '@fontsource/m-plus-rounded-1c/latin-500.css'
import '@fontsource/m-plus-rounded-1c/latin-700.css'
import './styles.css'
import App from './App.jsx'
import { createBackend } from './backend/index.js'
import { finishConnecting } from './spotify.js'

const [backend, spotifyNote] = await Promise.all([createBackend(), finishConnecting()])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App backend={backend} spotifyNote={spotifyNote} />
  </StrictMode>,
)
