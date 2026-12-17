# Firebase Hosting

The deployable app is `index.html`. From the repository root, install the Firebase CLI if needed, then run:

```sh
npm install -g firebase-tools
firebase login
firebase deploy --only hosting
```

The Firebase project is configured in `.firebaserc`, and the project already has a Hosting site named `wildcat-run-club`. A successful deployment prints the Hosting URL, `https://wildcat-run-club.web.app`.

In Firebase Console, confirm that the Hosting domain appears under **Authentication → Settings → Authorized domains**. Add `wildcat-run-club.web.app` if it is missing. Google sign-in also requires the Google provider to be enabled. Realtime Database access is controlled by its Rules tab; keep the coach email allowlist there rather than in this public repository.
