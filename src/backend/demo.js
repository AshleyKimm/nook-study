// Demo mode: everything stays in this browser, and the friends are made up.
import { cleanCode, showCode } from '../friends.js'
import { dayKey, weekKey } from '../stats.js'
import { loadStats, read, recordLocally, write } from '../storage.js'
import { FriendlyError } from './index.js'

const ME_KEY = 'nook.demo.me'
const FRIENDS_KEY = 'nook.demo.friends'

const NEW_ME = { name: 'You', avatar: '🦊', studying: '', vibe: '', hidden: false, code: 'NQQK2DEM' }

// Each sample friend repeats their own focus/break cycle, shifted by `offset`
// minutes, so the sidebar changes by itself.
const PEOPLE = {
  mina: { name: 'Mina', avatar: '🐰', studying: 'Organic chemistry flashcards', vibe: 'rain on the window', cycle: [50, 10], offset: 21, perDay: 95, streak: 12 },
  theo: { name: 'Theo', avatar: '🐻', studying: 'ECE 250 lab report', vibe: 'lofi beats', cycle: [25, 5], offset: 9, perDay: 70, streak: 4 },
  priya: { name: 'Priya', avatar: '🦉', studying: 'Thesis, chapter 2', vibe: '', cycle: [30, 25], offset: 34, perDay: 120, streak: 23 },
  sam: { name: 'Sam', avatar: '🐸', studying: 'Japanese reading', vibe: '', cycle: null, perDay: 35, streak: 1 },
  juno: { name: 'Juno', avatar: '🐧', studying: 'Linear algebra problem set', vibe: 'café noise', cycle: [25, 5], offset: 2, perDay: 55, streak: 2 },
  noa: { name: 'Noa', avatar: '🐱', studying: 'Sketchbook practice', vibe: 'city pop', cycle: [40, 15], offset: 5, perDay: 60, streak: 6 },
}

function sampleFriend(uid, date) {
  const { cycle, offset, perDay, streak, ...profile } = PEOPLE[uid]
  const now = date.getTime()
  const friend = { uid, ...profile, song: null, state: 'off', since: 0, seenAt: now }
  if (cycle) {
    const [focus, rest] = cycle
    const into = (now / 60_000 + offset) % (focus + rest)
    friend.state = into < focus ? 'focus' : 'break'
    friend.since = now - (into < focus ? into : into - focus) * 60_000
  }
  const daysIntoWeek = ((date.getDay() + 6) % 7) + 1
  friend.ranking = { week: weekKey(date), weekMinutes: perDay * daysIntoWeek, day: dayKey(date), streak }
  return friend
}

export function createDemoBackend() {
  let me = { ...NEW_ME, ...read(ME_KEY) }
  let lists = read(FRIENDS_KEY) ?? { friends: ['mina', 'theo', 'priya', 'sam'], requests: ['juno'] }
  const meListeners = new Set()
  const friendListeners = new Set()

  const currentMe = () => ({ uid: 'me', signedIn: true, settings: null, stats: loadStats(), ...me })
  const currentFriends = () => {
    const date = new Date()
    return {
      friends: lists.friends.map((uid) => sampleFriend(uid, date)),
      requests: lists.requests.map((uid) => ({ uid, name: PEOPLE[uid].name, avatar: PEOPLE[uid].avatar })),
    }
  }
  const emitMe = () => meListeners.forEach((listener) => listener(currentMe()))
  const emitFriends = () => friendListeners.forEach((listener) => listener(currentFriends()))

  function saveMe(changes) {
    me = { ...me, ...changes }
    write(ME_KEY, me)
    emitMe()
  }
  function saveLists(changes) {
    lists = { ...lists, ...changes }
    write(FRIENDS_KEY, lists)
    emitFriends()
  }
  const without = (list, uid) => list.filter((other) => other !== uid)

  setInterval(emitFriends, 10_000)

  return {
    mode: 'demo',
    watchMe(listener) {
      meListeners.add(listener)
      listener(currentMe())
      return () => meListeners.delete(listener)
    },
    watchFriends(listener) {
      friendListeners.add(listener)
      listener(currentFriends())
      return () => friendListeners.delete(listener)
    },
    saveSettings() {}, // the browser already keeps these
    saveProfile: async (changes) => saveMe(changes),
    setHidden: async (hidden) => saveMe({ hidden }),
    async recordFocus(minutes) {
      recordLocally(minutes)
      emitMe()
    },
    setPresence() {},
    setSong() {},
    async sendRequest(text) {
      const code = cleanCode(text)
      if (code.length !== 8) throw new FriendlyError('Friend codes have 8 letters and numbers, like ABCD-2345.')
      if (code === me.code) throw new FriendlyError('That’s your own code. Send it to a friend instead.')
      // Any other code works in the demo, and Noa says yes right away.
      if (lists.friends.includes('noa')) throw new FriendlyError(`${showCode(code)} belongs to Noa, who is already your friend.`)
      saveLists({ friends: [...lists.friends, 'noa'] })
      return 'Demo: Noa accepted your request.'
    },
    async acceptRequest(uid) {
      saveLists({ friends: [...lists.friends, uid], requests: without(lists.requests, uid) })
    },
    declineRequest: async (uid) => saveLists({ requests: without(lists.requests, uid) }),
    removeFriend: async (uid) => saveLists({ friends: without(lists.friends, uid) }),
  }
}
