// "Listening to" from Spotify, using Authorization Code with PKCE: no server
// and no client secret. Tokens stay in this browser, and friends only ever see
// the current song.
import { spotifyClientId } from './spotify-config.js'
import { read, write } from './storage.js'

const TOKENS_KEY = 'nook.spotify'
const PENDING_KEY = 'nook.spotify.pending'
const TOKEN_URL = 'https://accounts.spotify.com/api/token'

export const spotifyAvailable = Boolean(spotifyClientId)
export const spotifyConnected = () => Boolean(read(TOKENS_KEY))
export const disconnectSpotify = () => write(TOKENS_KEY, null)

const base64url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const randomText = () => base64url(crypto.getRandomValues(new Uint8Array(48)))

export async function challengeFor(verifier) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64url(new Uint8Array(hash))
}

const redirectUri = () => location.origin + location.pathname

export async function connectSpotify() {
  const pending = { verifier: randomText(), state: randomText() }
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  location.assign(
    'https://accounts.spotify.com/authorize?' +
      new URLSearchParams({
        client_id: spotifyClientId,
        response_type: 'code',
        redirect_uri: redirectUri(),
        scope: 'user-read-currently-playing',
        state: pending.state,
        code_challenge_method: 'S256',
        code_challenge: await challengeFor(pending.verifier),
      }),
  )
}

async function requestTokens(params) {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({ client_id: spotifyClientId, ...params }),
  })
  // A refused grant won't start working again; other errors might.
  if (response.status === 400 || response.status === 401) disconnectSpotify()
  if (!response.ok) throw new Error(`Spotify sign-in failed (${response.status})`)
  const data = await response.json()
  const tokens = {
    access: data.access_token,
    // Spotify only sometimes sends a new refresh token.
    refresh: data.refresh_token ?? params.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  }
  write(TOKENS_KEY, tokens)
  return tokens
}

// Call once when the page loads. Returns a message if coming back from Spotify
// didn't work out, otherwise null.
export async function finishConnecting() {
  const params = new URLSearchParams(location.search)
  const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null')
  if (!pending || !params.has('state')) return null
  sessionStorage.removeItem(PENDING_KEY)
  history.replaceState(null, '', location.pathname)

  if (params.get('state') !== pending.state) return 'Spotify didn’t connect. Please try again.'
  if (!params.has('code')) return 'Spotify wasn’t connected.'
  try {
    await requestTokens({
      grant_type: 'authorization_code',
      code: params.get('code'),
      redirect_uri: redirectUri(),
      code_verifier: pending.verifier,
    })
    return null
  } catch (error) {
    console.error(error)
    return 'Spotify didn’t connect. Please try again.'
  }
}

export function songFrom(data) {
  if (!data?.is_playing || data.currently_playing_type !== 'track' || !data.item) return null
  const url = data.item.external_urls?.spotify
  if (!url) return null // local files have no page to link back to
  return {
    title: data.item.name.slice(0, 200),
    artist: data.item.artists.map((a) => a.name).join(', ').slice(0, 200),
    url,
  }
}

// Returns { song, wait }: wait is how many seconds Spotify wants us to pause.
export async function currentSong() {
  let tokens = read(TOKENS_KEY)
  if (!tokens) return { song: null }
  if (tokens.expiresAt < Date.now() + 60_000) {
    tokens = await requestTokens({ grant_type: 'refresh_token', refresh_token: tokens.refresh })
  }
  const response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${tokens.access}` },
  })
  if (response.status === 200) return { song: songFrom(await response.json()) }
  if (response.status === 429) return { song: null, wait: Number(response.headers.get('Retry-After')) || 60 }
  if (response.status === 401) write(TOKENS_KEY, { ...tokens, expiresAt: 0 }) // refresh next time
  return { song: null }
}
