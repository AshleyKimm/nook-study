// Runs the real backend and the real security rules against the emulators,
// with several people signed in at once.
import { getApp } from 'firebase/app'
import { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { beforeAll, expect, test, vi } from 'vitest'
import { createFirebaseBackend } from '../src/backend/firebase.js'

const run = Date.now()

async function person(name) {
  const appName = `${name}-${run}`
  const backend = createFirebaseBackend({ projectId: 'demo-nook', apiKey: 'emulator' }, { emulator: true, name: appName })
  const p = { name, backend, me: null, list: null, db: getFirestore(getApp(appName)), email: `${name}.${run}@example.com` }
  backend.watchMe((me) => (p.me = me))
  backend.watchFriends((list) => (p.list = list))
  await backend.signUp(p.email, 'password', name)
  await vi.waitFor(() => expect(p.me?.signedIn).toBe(true), 10_000)
  return p
}
const soon = (check) => vi.waitFor(check, { timeout: 8000, interval: 50 })
const denied = (promise) => expect(promise).rejects.toMatchObject({ code: 'permission-denied' })

let ann, bo, cy
beforeAll(async () => {
  ;[ann, bo, cy] = await Promise.all(['Ann', 'Bo', 'Cy'].map(person))
})

test('a new account starts with a profile and a friend code', () => {
  expect(ann.me).toMatchObject({ name: 'Ann', hidden: false, state: 'off' })
  expect(ann.me.code).toMatch(/^[A-Z2-9]{8}$/)
})

test('strangers can’t see or contact each other without a code', async () => {
  await denied(getDoc(doc(cy.db, 'profiles', ann.me.uid)))
  await denied(getDoc(doc(cy.db, 'rankings', ann.me.uid)))
  await denied(getDoc(doc(cy.db, 'users', ann.me.uid)))
  await denied(getDocs(collection(cy.db, 'codes')))
  await denied(getDocs(collection(cy.db, 'profiles')))
  const request = { from: cy.me.uid, to: ann.me.uid, name: 'Cy', avatar: '🦊' }
  await denied(setDoc(doc(cy.db, 'requests', `${cy.me.uid}_${ann.me.uid}`), { ...request, code: cy.me.code }))
  await denied(setDoc(doc(cy.db, 'friendships', [ann.me.uid, cy.me.uid].sort().join('_')), { members: [ann.me.uid, cy.me.uid].sort() }))
})

test('nobody can change someone else’s profile, or save junk in their own', async () => {
  await denied(updateDoc(doc(cy.db, 'profiles', ann.me.uid), { name: 'Hacked' }))
  await denied(updateDoc(doc(cy.db, 'profiles', cy.me.uid), { name: 'x'.repeat(31) }))
  await denied(updateDoc(doc(cy.db, 'profiles', cy.me.uid), { extra: 1 }))
  await denied(updateDoc(doc(cy.db, 'profiles', cy.me.uid), { song: { title: 'a', artist: 'b', url: 'javascript:alert(1)' } }))
  await denied(updateDoc(doc(cy.db, 'rankings', cy.me.uid), { weekMinutes: 99999 }))
})

test('wrong codes explain themselves', async () => {
  await expect(ann.backend.sendRequest('abc')).rejects.toThrow('8 letters')
  await expect(ann.backend.sendRequest(ann.me.code)).rejects.toThrow('your own code')
  await expect(ann.backend.sendRequest('0000-0000')).rejects.toThrow('Nobody has that code')
})

test('adding a friend, then seeing them study live', async () => {
  await ann.backend.sendRequest(bo.me.code)
  await soon(() => expect(bo.list.requests).toMatchObject([{ uid: ann.me.uid, name: 'Ann' }]))
  // The sender can't accept on the other person's behalf.
  await denied(setDoc(doc(ann.db, 'friendships', [ann.me.uid, bo.me.uid].sort().join('_')), { members: [ann.me.uid, bo.me.uid].sort() }))

  await bo.backend.acceptRequest(ann.me.uid)
  await soon(() => {
    expect(ann.list.friends.map((f) => f.name)).toEqual(['Bo'])
    expect(bo.list.friends.map((f) => f.name)).toEqual(['Ann'])
    expect(bo.list.requests).toEqual([])
  })

  const started = Date.now()
  await bo.backend.saveProfile({ studying: 'Physics' })
  bo.backend.setPresence({ state: 'focus', since: started })
  bo.backend.setSong({ title: 'Song', artist: 'Artist', url: 'https://open.spotify.com/track/1' })
  await soon(() =>
    expect(ann.list.friends[0]).toMatchObject({ state: 'focus', since: started, studying: 'Physics', song: { title: 'Song' } }),
  )
  expect(Date.now() - started).toBeLessThan(2000)
  await expect(ann.backend.sendRequest(bo.me.code)).rejects.toThrow('already your friend')
})

test('minutes reach the friends’ ranking until you hide', async () => {
  await bo.backend.recordFocus(25)
  await soon(() => expect(ann.list.friends[0].ranking).toMatchObject({ weekMinutes: 25, streak: 1 }))
  await bo.backend.setHidden(true)
  await soon(() => expect(ann.list.friends[0].ranking).toBeNull())
  await bo.backend.recordFocus(50)
  await soon(() => expect(bo.me.stats).toMatchObject({ dayMinutes: 75, bestSession: 50 }))
  expect(ann.list.friends[0].ranking).toBeNull()
  await bo.backend.setHidden(false)
  await soon(() => expect(ann.list.friends[0].ranking).toMatchObject({ weekMinutes: 75 }))
})

test('settings and minutes are there after signing in again', async () => {
  const settings = { ...bo.me.settings, length: 'long' }
  bo.backend.saveSettings(settings)
  await bo.backend.signOut()
  await soon(() => expect(bo.me.signedIn).toBe(false))
  await soon(() => expect(ann.list.friends[0].state).toBe('off'))
  await expect(bo.backend.signIn(bo.email, 'wrong-password')).rejects.toThrow('match')
  await bo.backend.signIn(bo.email, 'password')
  await soon(() => expect(bo.me).toMatchObject({ settings: { length: 'long' }, stats: { dayMinutes: 75 } }))
})

test('two people who ask each other become friends', async () => {
  await cy.backend.sendRequest(bo.me.code)
  await soon(() => expect(bo.list.requests.length).toBe(1))
  expect(await bo.backend.sendRequest(cy.me.code)).toContain('friends now')
  await soon(() => expect(cy.list.friends.length).toBe(1))
})

test('a removed friend loses access and can’t come back uninvited', async () => {
  await bo.backend.removeFriend(cy.me.uid)
  await soon(() => expect(cy.list.friends).toEqual([]))
  await denied(getDoc(doc(cy.db, 'profiles', bo.me.uid)))
  await denied(setDoc(doc(cy.db, 'friendships', [bo.me.uid, cy.me.uid].sort().join('_')), { members: [bo.me.uid, cy.me.uid].sort() }))
})

test('deleting an account removes everything, but only with the right password', async () => {
  const { uid, code } = bo.me
  await expect(bo.backend.deleteAccount('wrong-password')).rejects.toThrow()
  expect(bo.me.uid).toBe(uid)
  await bo.backend.deleteAccount('password')
  await soon(() => {
    expect(bo.me.signedIn).toBe(false)
    expect(ann.list.friends).toEqual([])
  })
  expect((await getDoc(doc(ann.db, 'codes', code))).exists()).toBe(false)
  await expect(bo.backend.signIn(bo.email, 'password')).rejects.toThrow('match')
})
