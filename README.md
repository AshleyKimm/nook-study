# Nook

A cozy study timer you share with friends. Pick a sky, start a session, and see who else is locking in right now.

> 🚧 Early days: the plan is below, and the [issues](../../issues) track each step.

![Nook at night: a focus timer under the moon and stars, with a sidebar showing which friends are studying](docs/night.png)

| Day | Sunset, with the weekly ranking | On a phone |
| --- | --- | --- |
| ![Nook by day, with the sun and clouds behind the timer](docs/day.png) | ![Nook at sunset, with friends ranked by minutes studied this week](docs/sunset.png) | <img src="docs/phone.png" alt="Nook on a phone at night" width="200"> |

_Screenshots from demo mode, with made-up friends._

## The idea

Studying alone is hard. Studying in a loud group chat is worse. Nook sits in between: a calm timer under a drifting sky, with a quiet sidebar showing which friends are studying too, like a café where everyone has headphones on.

## Version 1

**Study timer**
- Focus and break cycles (25/5, 50/10 or custom), or a stopwatch.
- Hide the countdown and show the current time instead.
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

Then open the address it prints. Without any setup, Nook runs in **demo mode**: everything works, the friends are made up, and your settings and minutes stay in your browser.

- `npm test` checks the timer, statistics, sky and friend logic.
- `npm run build` makes the production site in `dist/`.

Focus sessions count when they run to the end, and stopwatch sessions when you press Finish. On Auto, the sky follows your clock. Sunrise and sunset are estimated from the date and your time zone, without asking for your location, so they can be up to about an hour off.

### Turn on accounts and friends

Follow the steps in [`src/firebase-config.js`](src/firebase-config.js): create a Firebase project, turn on Google and Email/Password sign-in, publish [`firestore.rules`](firestore.rules), and paste in your web app's config. When you publish the site, add its address under Authentication > Settings > Authorized domains.

To try accounts without a Firebase project, use the emulators (they need Java 25 or newer):

```sh
npm run emulators       # in one terminal
npm run dev:emulator    # in another
npm run test:firebase   # tests accounts, friends and the security rules
```

### Turn on Spotify

Follow the steps in [`src/spotify-config.js`](src/spotify-config.js). Until Spotify approves an app, only its owner (who needs Premium) and up to five people they add can connect. Everyone else can type what they're listening to.

## Sounds and font

- **Chime, rain and café:** generated in the browser by [`src/audio.js`](src/audio.js) with the Web Audio API. They are original to this project, with no recordings or third-party samples, so there is no outside licence to follow.
- **Font:** [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c), SIL Open Font License 1.1, installed from [Fontsource](https://fontsource.org).
