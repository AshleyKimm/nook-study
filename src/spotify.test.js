import { expect, test } from 'vitest'
import { challengeFor, songFrom } from './spotify.js'

test('the PKCE challenge matches the example in RFC 7636', async () => {
  expect(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
    'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
  )
})

test('only a playing track with a Spotify page is shown', () => {
  const track = {
    is_playing: true,
    currently_playing_type: 'track',
    item: { name: 'Song', artists: [{ name: 'A' }, { name: 'B' }], external_urls: { spotify: 'https://open.spotify.com/track/1' } },
  }
  expect(songFrom(track)).toEqual({ title: 'Song', artist: 'A, B', url: 'https://open.spotify.com/track/1' })
  expect(songFrom({ ...track, is_playing: false })).toBeNull()
  expect(songFrom({ ...track, currently_playing_type: 'episode' })).toBeNull()
  expect(songFrom({ ...track, item: null })).toBeNull()
})
