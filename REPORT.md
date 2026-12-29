# Version 1 build report

All five steps in ISSUES.md are built, on the `version-1` branch. Nothing has been pushed.

## Try it

`npm install`, then `npm run dev`. With no setup it runs as a demo with sample friends.

## What you need to do

1. **Firebase:** follow the steps in `src/firebase-config.js`. Publish `firestore.rules` before inviting anyone.
2. **Spotify (optional):** follow the steps in `src/spotify-config.js`.

## Choices made along the way

- The build instructions arrived cut off at "## How to", so anything after that heading was not followed. That's why the work is on a branch and not pushed.
- **Three statuses.** Paused shows as "on break". Having Nook open without a session shows as offline.
- **Closing the tab mid-session** shows as offline to friends after about 2.5 minutes. Firestore can't detect a closed tab, so the app checks in every minute instead.
- **Friend codes** are required to send a request. The other person has to accept.
- **Rankings:** hiding yourself removes your weekly minutes and streak from the database's shared area, not just from the screen. Personal bests are only visible to you.
- **Minutes are reported by each person's browser.** The rules block impossible totals, but someone determined could still inflate their own.
- **First sign-in** brings along the settings and minutes already in that browser.
- **Stopwatch** counts whole minutes when you press Finish. Reset throws the session away.

## Not tested

- A real Firebase project and Google sign-in. Accounts, friends, status, rankings and security rules were tested against the Firebase emulators with email accounts.
- Real Spotify. The whole flow was tested against a stand-in for Spotify's servers.
- The sounds, by ear.

## Before a public launch

- Spotify asks apps to show its logo next to song information. Nook currently says "on Spotify" in text and links to the song.
- Spotify's published policy doesn't say whether showing a song to friends is fine. Ask them when applying for wider access.
- Add password reset by email, which isn't built yet.
