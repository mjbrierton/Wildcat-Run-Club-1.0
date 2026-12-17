# Firebase Hosting

The deployable app is `index.html`. From the repository root, install the Firebase CLI if needed, then run:

```sh
npm install -g firebase-tools
firebase login
firebase deploy --only hosting
```

The Firebase project is configured in `.firebaserc`, and the project already has a Hosting site named `wildcat-run-club`. A successful deployment prints the Hosting URL, `https://wildcat-run-club.web.app`.

In Firebase Console, confirm that the Hosting domain appears under **Authentication → Settings → Authorized domains**. Add `wildcat-run-club.web.app` if it is missing. Google sign-in also requires the Google provider to be enabled. Realtime Database access is controlled by its Rules tab; keep the coach email allowlist there rather than in this public repository.

To keep Coach mode limited to the same email allowlist as database writes, add the following `coachAccess` rule alongside the existing `clubState` rule. Replace the three placeholder emails with the same coach addresses used in the `clubState` `.write` expression. The app checks `/coachAccess/{uid}` before enabling Coach mode; unauthorized Google accounts are signed out. Public scoreboard reads remain enabled.

```json
{
  "rules": {
    "clubState": {
      ".read": true,
      ".write": "auth != null && auth.token.email_verified === true && auth.token.firebase.sign_in_provider === 'google.com' && (auth.token.email === 'COACH_EMAIL_1' || auth.token.email === 'COACH_EMAIL_2' || auth.token.email === 'COACH_EMAIL_3')"
    },
    "coachAccess": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid && auth.token.email_verified === true && auth.token.firebase.sign_in_provider === 'google.com' && (auth.token.email === 'COACH_EMAIL_1' || auth.token.email === 'COACH_EMAIL_2' || auth.token.email === 'COACH_EMAIL_3')",
        ".write": false
      }
    }
  }
}
```
