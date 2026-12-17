# Firebase Hosting

The deployable app is `index.html`. From the repository root, install the Firebase CLI if needed, then run:

```sh
npm install -g firebase-tools
firebase login
firebase deploy --only hosting
```

The default Firebase project is configured in `.firebaserc`. The deploy command prints the Hosting URL, usually `https://wildcat-run-club-2.web.app`.

In Firebase Console, confirm that the Hosting domain appears under **Authentication → Settings → Authorized domains**. Google sign-in also requires the Google provider to be enabled. Realtime Database access is controlled by its Rules tab; keep the coach email allowlist there rather than in this public repository.
