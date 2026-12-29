import { firebaseConfig } from '../firebase-config.js'

// Both backends offer the same functions, so the rest of the app doesn't need
// to know which one is running. Firebase is only downloaded when it's used.
export async function createBackend() {
  const emulator = import.meta.env.MODE === 'emulator'
  if (emulator || firebaseConfig) {
    const { createFirebaseBackend } = await import('./firebase.js')
    // Projects named demo-* only ever exist inside the emulator.
    const config = emulator ? { projectId: 'demo-nook', apiKey: 'emulator' } : firebaseConfig
    return createFirebaseBackend(config, { emulator })
  }
  const { createDemoBackend } = await import('./demo.js')
  return createDemoBackend()
}

// Reasons shown to people as they are.
export class FriendlyError extends Error {}
