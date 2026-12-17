# Firebase Hosting

The deployable app is `index.html`. From the repository root, install the Firebase CLI if needed, then run:

```sh
npm install -g firebase-tools
firebase login
firebase hosting:sites:create wildcat-run-club --project wildcat-run-club-2
firebase deploy --only hosting:club
```

The Firebase project and Hosting target are configured in `.firebaserc`. If `wildcat-run-club` is already taken as a Hosting site ID, choose another available ID and update its target mapping in `.firebaserc`. A successful deployment prints the Hosting URL, `https://wildcat-run-club.web.app` if that site ID is available.

In Firebase Console, confirm that the Hosting domain appears under **Authentication → Settings → Authorized domains**. Add `wildcat-run-club.web.app` if it is missing. Google sign-in also requires the Google provider to be enabled. Realtime Database access is controlled by its Rules tab; keep the coach email allowlist there rather than in this public repository.
