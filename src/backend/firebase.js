// Accounts, friends and live status on Firebase. The collections and who may
// read them are described in firestore.rules.
import { initializeApp } from 'firebase/app'
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { CHECK_IN_MS, cleanCode, makeCode } from '../friends.js'
import { EMPTY_STATS, addSession } from '../stats.js'
import { cleanSettings, clearLocalStats, loadSettings, loadStats, recordLocally } from '../storage.js'
import { FriendlyError } from './index.js'

const MESSAGES = {
  'auth/invalid-credential': 'That email and password don’t match.',
  'auth/wrong-password': 'That email and password don’t match.',
  'auth/user-not-found': 'That email and password don’t match.',
  'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
  'auth/invalid-email': 'That doesn’t look like an email address.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/missing-password': 'Enter your password.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/popup-closed-by-user': 'The Google window was closed before you signed in.',
  'auth/cancelled-popup-request': 'The Google window was closed before you signed in.',
  'auth/user-mismatch': 'Choose the Google account you use for Nook.',
}

async function friendly(work) {
  try {
    return await work()
  } catch (error) {
    if (error instanceof FriendlyError) throw error
    console.error(error)
    throw new FriendlyError(MESSAGES[error.code] ?? 'That didn’t work. Check your connection and try again.')
  }
}

const pairId = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`)

const rankingFrom = ({ week, weekMinutes, day, streak }) => ({
  week,
  weekMinutes: Math.min(weekMinutes, 10080),
  day,
  streak,
})

export function createFirebaseBackend(config, { emulator = false, name } = {}) {
  const app = initializeApp(config, name)
  const auth = getAuth(app)
  const db = getFirestore(app)
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }

  let me = null // null until we know whether someone is signed in
  let friends = { friends: [], requests: [] }
  let newName = null // the name typed while creating an account
  let deleting = false
  let presence = { state: 'off', since: 0 }
  let stopWatching = () => {}
  const meListeners = new Set()
  const friendListeners = new Set()

  function setMe(next) {
    me = next
    meListeners.forEach((listener) => listener(me))
  }
  function setFriends(next) {
    friends = next
    friendListeners.forEach((listener) => listener(friends))
  }
  const guest = (error) => ({ signedIn: false, uid: null, settings: null, stats: loadStats(), error })

  /* ---------- Account ---------- */

  // The first sign-in creates the account, starting from this browser's
  // settings and minutes.
  async function ensureAccount(user) {
    if ((await getDoc(doc(db, 'users', user.uid))).exists()) return
    const stats = loadStats()
    const displayName = (newName || user.displayName || 'New friend').trim().slice(0, 30)
    for (let attempt = 1; ; attempt++) {
      const code = makeCode()
      const batch = writeBatch(db)
      batch.set(doc(db, 'users', user.uid), { settings: loadSettings(), stats, hidden: false, code })
      batch.set(doc(db, 'codes', code), { uid: user.uid })
      batch.set(doc(db, 'rankings', user.uid), rankingFrom(stats))
      batch.set(doc(db, 'profiles', user.uid), {
        name: displayName,
        avatar: '🦊',
        studying: '',
        vibe: '',
        song: null,
        state: 'off',
        since: 0,
        seenAt: serverTimestamp(),
      })
      try {
        await batch.commit()
        clearLocalStats() // they belong to the account now
        return
      } catch (error) {
        if (attempt === 3) throw error // otherwise the code was probably taken
      }
    }
  }

  function watchAccount(uid) {
    let account
    let profile
    const update = () => {
      if (!account || !profile) return
      setMe({
        signedIn: true,
        uid,
        ...profile,
        code: account.code,
        hidden: account.hidden,
        settings: cleanSettings(account.settings),
        stats: { ...EMPTY_STATS, ...account.stats },
      })
    }
    const fail = (error) => console.error(error)
    const stops = [
      onSnapshot(doc(db, 'users', uid), (snap) => {
        if (snap.exists()) account = snap.data()
        update()
      }, fail),
      onSnapshot(doc(db, 'profiles', uid), (snap) => {
        if (snap.exists()) profile = snap.data()
        update()
      }, fail),
    ]
    return () => stops.forEach((stop) => stop())
  }

  onAuthStateChanged(auth, async (user) => {
    stopWatching()
    stopWatching = () => {}
    setFriends({ friends: [], requests: [] })
    if (!user) {
      setMe(guest())
      return
    }
    try {
      await ensureAccount(user)
    } catch (error) {
      console.error(error)
      if (auth.currentUser?.uid === user.uid) {
        setMe(guest('Couldn’t load your account. Check your connection and reload.'))
      }
      return
    }
    if (auth.currentUser?.uid !== user.uid) return
    const stops = [watchAccount(user.uid), watchFriendships(user.uid)]
    stopWatching = () => stops.forEach((stop) => stop())
  })

  /* ---------- Friends ---------- */

  function watchFriendships(uid) {
    const people = new Map() // uid -> { profile, ranking, stop }
    let requests = []

    const update = () => {
      const list = [...people].filter(([, p]) => p.profile)
      setFriends({
        friends: list.map(([id, p]) => ({
          uid: id,
          ...p.profile,
          seenAt: p.profile.seenAt.toMillis(),
          ranking: p.ranking,
        })),
        requests: requests.filter((r) => !people.has(r.uid)),
      })
    }

    function watchFriend(id) {
      const person = { profile: null, ranking: null }
      const ignore = () => {} // they removed us; the friendship listener cleans up
      const stops = [
        onSnapshot(doc(db, 'profiles', id), (snap) => {
          person.profile = snap.exists() ? snap.data({ serverTimestamps: 'estimate' }) : null
          update()
        }, ignore),
        onSnapshot(doc(db, 'rankings', id), (snap) => {
          person.ranking = snap.exists() ? snap.data() : null
          update()
        }, ignore),
      ]
      person.stop = () => stops.forEach((stop) => stop())
      people.set(id, person)
    }

    const stopFriendships = onSnapshot(
      query(collection(db, 'friendships'), where('members', 'array-contains', uid)),
      { includeMetadataChanges: true },
      (snap) => {
        // Wait for the server: until it has the friendship, it won't let us
        // read the new friend's profile.
        const ids = new Set(
          snap.docs
            .filter((d) => !d.metadata.hasPendingWrites)
            .map((d) => d.data().members.find((member) => member !== uid)),
        )
        for (const [id, person] of people) {
          if (!ids.has(id)) {
            person.stop()
            people.delete(id)
          }
        }
        for (const id of ids) if (!people.has(id)) watchFriend(id)
        update()
      },
      (error) => console.error(error),
    )
    const stopRequests = onSnapshot(
      query(collection(db, 'requests'), where('to', '==', uid)),
      (snap) => {
        requests = snap.docs.map((d) => ({ uid: d.data().from, name: d.data().name, avatar: d.data().avatar }))
        update()
      },
      (error) => console.error(error),
    )
    return () => {
      stopFriendships()
      stopRequests()
      people.forEach((person) => person.stop())
    }
  }

  function acceptRequest(uid) {
    return friendly(async () => {
      const batch = writeBatch(db)
      batch.set(doc(db, 'friendships', pairId(me.uid, uid)), { members: [me.uid, uid].sort() })
      batch.delete(doc(db, 'requests', `${uid}_${me.uid}`))
      await batch.commit()
    })
  }

  /* ---------- Status ---------- */

  const updateProfile = (changes) =>
    updateDoc(doc(db, 'profiles', me.uid), changes).catch((error) => console.error(error))

  setInterval(() => {
    if (me?.signedIn && !deleting && presence.state !== 'off') updateProfile({ seenAt: serverTimestamp() })
  }, CHECK_IN_MS)

  return {
    mode: 'firebase',
    watchMe(listener) {
      meListeners.add(listener)
      if (me) listener(me)
      return () => meListeners.delete(listener)
    },
    watchFriends(listener) {
      friendListeners.add(listener)
      listener(friends)
      return () => friendListeners.delete(listener)
    },

    signInWithGoogle: () => friendly(() => signInWithPopup(auth, new GoogleAuthProvider())),
    signIn: (email, password) => friendly(() => signInWithEmailAndPassword(auth, email, password)),
    signUp: (email, password, displayName) =>
      friendly(async () => {
        newName = displayName
        await createUserWithEmailAndPassword(auth, email, password)
      }),
    async signOut() {
      if (presence.state !== 'off') {
        presence = { state: 'off', since: 0 }
        await updateProfile({ ...presence, song: null, seenAt: serverTimestamp() })
      }
      await signOut(auth)
    },
    usesPassword: () => auth.currentUser?.providerData.some((p) => p.providerId === 'password') ?? false,
    // Firebase asks for a fresh sign-in before deleting. Doing that first also
    // means a wrong password can't leave an account half deleted.
    deleteAccount: (password) =>
      friendly(async () => {
        const user = auth.currentUser
        if (password === undefined) await reauthenticateWithPopup(user, new GoogleAuthProvider())
        else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))

        const { uid, code } = me
        const mine = (name, field, op) => getDocs(query(collection(db, name), where(field, op, uid)))
        const linked = await Promise.all([
          mine('friendships', 'members', 'array-contains'),
          mine('requests', 'to', '=='),
          mine('requests', 'from', '=='),
        ])
        deleting = true
        try {
          const batch = writeBatch(db)
          linked.forEach((snap) => snap.docs.forEach((d) => batch.delete(d.ref)))
          for (const name of ['users', 'profiles', 'rankings']) batch.delete(doc(db, name, uid))
          batch.delete(doc(db, 'codes', code))
          await batch.commit()
          await deleteUser(user)
        } finally {
          deleting = false
        }
      }),

    saveSettings(settings) {
      if (me?.signedIn) {
        updateDoc(doc(db, 'users', me.uid), { settings }).catch((error) => console.error(error))
      }
    },
    saveProfile: (changes) => friendly(() => updateDoc(doc(db, 'profiles', me.uid), changes)),
    setHidden: (hidden) =>
      friendly(async () => {
        const batch = writeBatch(db)
        const ranking = doc(db, 'rankings', me.uid)
        batch.update(doc(db, 'users', me.uid), { hidden })
        if (hidden) batch.delete(ranking)
        else batch.set(ranking, rankingFrom(me.stats))
        await batch.commit()
      }),
    recordFocus: (minutes) =>
      friendly(async () => {
        if (!me?.signedIn) {
          recordLocally(minutes)
          setMe(guest())
          return
        }
        const stats = addSession(me.stats, minutes, new Date())
        const batch = writeBatch(db)
        batch.update(doc(db, 'users', me.uid), { stats })
        if (!me.hidden) batch.set(doc(db, 'rankings', me.uid), rankingFrom(stats))
        await batch.commit()
      }),
    setPresence(next) {
      // Another tab may be mid-session, so only clear a status this one set.
      const wasOff = presence.state === 'off'
      presence = next
      if (!me?.signedIn || (wasOff && next.state === 'off')) return
      // A session that was cut off may have left its song behind.
      updateProfile({ ...next, seenAt: serverTimestamp(), ...(wasOff && { song: null }) })
    },
    setSong(song) {
      if (me?.signedIn) updateProfile({ song })
    },

    sendRequest: (text) =>
      friendly(async () => {
        const code = cleanCode(text)
        if (code.length !== 8) throw new FriendlyError('Friend codes have 8 letters and numbers, like ABCD-2345.')
        if (code === me.code) throw new FriendlyError('That’s your own code. Send it to a friend instead.')
        const owner = await getDoc(doc(db, 'codes', code))
        if (!owner.exists()) throw new FriendlyError('Nobody has that code. Check it with your friend.')
        const to = owner.data().uid
        const friend = friends.friends.find((f) => f.uid === to)
        if (friend) throw new FriendlyError(`${friend.name} is already your friend.`)
        const asked = friends.requests.find((r) => r.uid === to)
        if (asked) {
          await acceptRequest(to)
          return `${asked.name} had already asked you, so you’re friends now.`
        }
        const request = doc(db, 'requests', `${me.uid}_${to}`)
        if (!(await getDoc(request)).exists()) {
          await setDoc(request, { from: me.uid, to, code, name: me.name, avatar: me.avatar })
        }
        return 'Request sent. They’ll show up here once they accept.'
      }),
    acceptRequest,
    declineRequest: (uid) => friendly(() => deleteDoc(doc(db, 'requests', `${uid}_${me.uid}`))),
    removeFriend: (uid) => friendly(() => deleteDoc(doc(db, 'friendships', pairId(me.uid, uid)))),
  }
}
