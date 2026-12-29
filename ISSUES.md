# Nook: version 1 issues
Each section below is one GitHub issue: the heading is the title, the text under it is the body.

---

## Step 1: Study timer and sky background

The first usable version: no accounts yet, everything runs in the browser.

**Timer**
- [ ] Set up React + Vite
- [ ] Focus and break lengths: 25/5, 50/10 or custom
- [ ] Start, pause, reset and skip break
- [ ] A big, calm timer in the middle of the screen
- [ ] A gentle sound when a focus or break ends
- [ ] A summary at the end: minutes studied today

**Sky**
- [ ] Day, sunset and night backgrounds
- [ ] Follow the time of day automatically, or pick one
- [ ] Slow drifting clouds by day, twinkling stars at night
- [ ] Optional rain or café sound, with a volume slider
- [ ] Respect "reduce motion" in system settings

**Done when:** someone can open the page and study a full session with no account.

---

## Step 2: Sign-in and profiles

- [ ] Create a Firebase project and turn on Authentication (Google + Email/Password)
- [ ] Sign in and sign out
- [ ] Profile: display name, avatar, and what you're studying ("ECE 250 lab")
- [ ] Save timer settings and today's minutes to your account
- [ ] Firestore security rules: only you can change your own profile
- [ ] Delete account

**Done when:** your settings and study minutes follow you to another device.

---

## Step 3: Friends and live studying status

The Discord-style sidebar.

- [ ] Each person gets a friend code
- [ ] Add a friend by code; they accept or decline
- [ ] Sidebar of friends with a status dot: 🟢 studying, 🌙 on break, ⚪ offline
- [ ] Show what each friend is working on and for how long
- [ ] Status updates live when a friend starts or stops a session
- [ ] Remove a friend
- [ ] Security rules: only friends can see your status

**Later:** study rooms where a few friends share one timer.

**Done when:** two accounts on two devices can see each other start studying within a second or two.

---

## Step 4: Cozy weekly rankings and streaks

Rankings that help people lock in without making them anxious.

- [ ] Friends-only weekly ranking by minutes studied
- [ ] Resets every Monday
- [ ] Streaks: days in a row with at least one session
- [ ] Personal bests (longest session, best week)
- [ ] Setting to hide yourself from rankings
- [ ] Count only completed focus time, not paused time

**Done when:** you can see this week's ranking among friends and your current streak.

---

## Step 5: Spotify "listening to"

Show "🎧 listening to *song* · *artist*" under each friend's status.

**Check first:** apps using Spotify's Web API start in development mode, which only works for a small number of approved users. Read Spotify's current developer terms before building this.

- [ ] Register an app in the Spotify Developer Dashboard
- [ ] "Connect Spotify" button (log in with Spotify, PKCE flow, no client secret in the browser)
- [ ] Read the currently playing track every so often while studying
- [ ] Show it in the friends sidebar
- [ ] Disconnect Spotify at any time
- [ ] Fallback for everyone else: type your own status, like "lofi beats 🎶"

**Done when:** a friend can see what you're listening to, or your typed status if you haven't connected Spotify.
