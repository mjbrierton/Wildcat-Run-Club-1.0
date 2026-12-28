# Firebase Hosting

The deployable app is `index.html`. From the repository root, install the Firebase CLI if needed, then run:

```sh
npm install -g firebase-tools
firebase login
firebase deploy --only hosting
```

The Firebase project is configured in `.firebaserc`, and the project already has a Hosting site named `wildcat-run-club`. A successful deployment prints the Hosting URL, `https://wildcat-run-club.web.app`.

## App Check (monitor mode)

The app turns on Firebase App Check with reCAPTCHA Enterprise (`APP_CHECK_SITE_KEY` in `index.html`). Each visit gets a quiet check that shows Firebase the request came from this site. Students never see a puzzle. **Enforcement stays off**, so requests without a check still work, including from a Chromebook whose filter or ad blocker stops reCAPTCHA, and the nightly backup.

- After Jan 4, open **Firebase Console → App Check → APIs → Realtime Database** and look at the chart: most requests should show as **Verified**. Unverified ones are old app versions, blocked reCAPTCHA, or anything that isn't this site.
- **Tell Claude before you select Enforce.** Enforcing blocks every request without a check, which today includes the nightly backup and any Chromebook where reCAPTCHA is blocked. The backup needs its own pass (a debug token) first.
- To turn App Check off in the app, set `APP_CHECK_SITE_KEY` to `''` and deploy. Nothing else changes.

## Deploy from GitHub Actions

After the `Deploy Firebase Hosting` workflow is merged to `main` and the one-time setup below is complete, deploy without the Firebase CLI:

1. Open the repository's **Actions** tab and select **Deploy Firebase Hosting**.
2. Select **Run workflow**, choose `main`, check **Confirm deployment to the live Firebase site**, and start the workflow.
3. Wait for the run to finish, then visit `https://wildcat-run-club.web.app`.

The workflow only deploys from `main` and uses **Workload Identity Federation**: GitHub gets short-lived Google Cloud credentials, so no downloadable service-account key or GitHub secret is needed.

### One-time keyless authentication setup

Use the Google Cloud project `wildcat-run-club`. The service account created for deployment must have the **Firebase Hosting Admin** role on that project, and the **IAM Service Account Credentials API** must be enabled.

1. In Google Cloud Console, open **IAM & Admin → Workload Identity Federation** and create a pool named `github-deploy-pool`.
2. In that pool, add an **OpenID Connect (OIDC)** provider named `github`. Use issuer `https://token.actions.githubusercontent.com` and the default audience. Add these attribute mappings:
   - `google.subject` → `assertion.sub`
   - `attribute.repository` → `assertion.repository`
3. Set the provider's attribute condition to:
   `assertion.repository == 'mjbrierton/Wildcat-Run-Club-1.0' && assertion.ref == 'refs/heads/main'`
   This limits the identity to this repository's `main` branch.
4. On the deployment service account, grant **Workload Identity User** to this principal set, replacing `PROJECT_NUMBER` with the numeric project number and keeping the repository name exactly as shown:
   `principalSet://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github-deploy-pool/attribute.repository/mjbrierton/Wildcat-Run-Club-1.0`
5. In GitHub, open **Settings → Secrets and variables → Actions → Variables** and add two repository variables:
   - `GCP_WORKLOAD_IDENTITY_PROVIDER`: `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github-deploy-pool/providers/github`
   - `FIREBASE_SERVICE_ACCOUNT_EMAIL`: the deployment service account's email address

No private key is created or copied. Keep the provider condition restricted to the repository and `main` branch.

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

## Head Coach (hidden pages)

Unfinished pages are listed in `HIDDEN_PAGES` in `index.html`. They show in the More menu, marked with a crossed-out eye, only for an account marked as Head Coach, and only in Coach View. Everyone else sees no sign of them. This keeps a page out of sight, not secret, because this repository is public.

1. In **Realtime Database → Rules**, copy the current rules into a safe place first. Then add this block inside `"rules"`, beside `"coachAccess"`, and change nothing else:

   ```json
   "headCoach": {
     "$uid": {
       ".read": "auth != null && auth.uid === $uid",
       ".write": false
     }
   },
   ```

2. In **Authentication → Users**, copy the User UID of each Head Coach account.
3. In **Realtime Database → Data**, add a key named `headCoach` at the top level, with one child for each User UID set to `true` (a boolean). Leave `coachAccess` and `clubState` alone. The account also needs its usual `coachAccess` entry.

To undo it, delete the `headCoach` key and put the saved rules back.

## Schedule (saving edits)

The Schedule page shows the plan built into `index.html` until the Head Coach saves a change. Saved changes live under their own `schedule` key, apart from `clubState`, so they never touch scores or badges. Until the rule below is in place, the page still works but Firebase refuses every edit.

1. In **Realtime Database → Rules**, copy the current rules into a safe place first. The Head Coach setup above must already be done.
2. Add this block inside `"rules"`, beside `"headCoach"`, and change nothing else:

   ```json
   "schedule": {
     ".read": true,
     ".write": "auth != null && root.child('headCoach').child(auth.uid).val() === true"
   },
   ```

3. Select **Publish**, then reload the app.

To undo it, put the saved rules back. Deleting the `schedule` key returns the page to the built-in plan. Anyone can read this key, so nothing private goes in the schedule.
