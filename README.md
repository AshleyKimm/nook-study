# Nook

A cozy study timer you share with friends. Pick a sky, start a session, and see who else is locking in right now.

> 🚧 Early days: the plan is below, and the [issues](../../issues) track each step.

## The idea

Studying alone is hard. Studying in a loud group chat is worse. Nook sits in between: a calm timer under a drifting sky, with a quiet sidebar showing which friends are studying too, like a café where everyone has headphones on.

## Version 1

**Study timer**
- Focus and break cycles (25/5, 50/10 or custom).
- A big, calm timer in the middle of the screen.
- A short summary when a session ends.

**Friends (Discord-style)**
- A sidebar of friends with a status dot: 🟢 studying, 🌙 on break, ⚪ offline.
- What each friend is working on and how long they've been going.
- Add friends with a friend code.

**Sky backgrounds**
- Day, sunset and night with stars: follows the time of day, or pick one.
- Slow clouds or twinkling stars, and optional rain or café sounds.

**Cozy rankings**
- Friends-only weekly rankings that reset every Monday.
- Streaks and personal bests.
- You can hide yourself from the rankings.

**Listening to (Spotify)**
- "🎧 listening to *song* · *artist*" under each friend's status.
- Each person connects their own Spotify account.
- Spotify only lets a few approved people use an app until Spotify reviews it, so this comes last. Until then, friends can type their own status instead.

## Build order

1. Timer and sky background (works without an account)
2. Sign-in and profiles
3. Friends and live studying status
4. Weekly friend rankings and streaks
5. Spotify "listening to"

## Tech

- **React + Vite** for the website
- **Firebase** for accounts, friends and live status (Authentication + Firestore)

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints. `npm test` checks the timer logic, and `npm run build` makes the production site in `dist/`.

Settings and today's minutes stay in your browser (localStorage). Only focus sessions that run to the end count toward today.

On Auto, the sky follows your clock. Sunrise and sunset are estimated from the date and your time zone, without asking for your location, so they can be up to about an hour off.

## Sounds and font

- **Chime, rain and café:** generated in the browser by [`src/audio.js`](src/audio.js) with the Web Audio API. They are original to this project, with no recordings or third-party samples, so there is no outside licence to follow.
- **Font:** [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c), SIL Open Font License 1.1, installed from [Fontsource](https://fontsource.org).
