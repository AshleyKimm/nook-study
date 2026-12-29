// Paste your Firebase keys here to turn on accounts and real friends.
//
// 1. Create a project at https://console.firebase.google.com
// 2. Build > Authentication: turn on Google and Email/Password.
// 3. Build > Firestore Database: create one, then publish firestore.rules
//    (npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID).
// 4. Project settings > Your apps > Web app: copy the config over the null below:
//
//    export const firebaseConfig = {
//      apiKey: '...',
//      authDomain: '...',
//      projectId: '...',
//      appId: '...',
//    }
//
// These values are not secrets: they end up in every visitor's browser. What
// protects people's data is firestore.rules.
//
// While this is null, Nook runs in demo mode with sample friends.
export const firebaseConfig = null
