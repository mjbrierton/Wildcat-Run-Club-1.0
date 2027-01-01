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

## Nightly scoreboard backup

Every night at 9 PM Chicago time (10 PM in summer), the **Nightly scoreboard backup** workflow saves a copy of the scoreboard (`clubState`). It reads it the same public way the site does, so it needs no keys and writes nothing to Firebase or to this repository.

- **Where the copies are:** **Actions → Nightly scoreboard backup**, then open a night's run. Under **Artifacts**, `wildcat-scoreboard-YYYY-MM-DD` downloads a zip with two files: a `.json` copy (the one you restore from) and a `.csv` spreadsheet (opens in Google Sheets or Excel).
- **How long they last:** 90 days, then GitHub deletes them. Download any copy you want to keep longer.
- **Make one now:** on the same page, select **Run workflow** on `main`.
- **If a night fails:** GitHub emails you. An empty scoreboard, or one without rounds, fails on purpose so a bad copy is never mistaken for a good one.
- **Who can download them:** this repository is public, so any signed-in GitHub user could download a copy. That's the same scoreboard anyone can already read on the site. It holds class, team and teacher names and points, and no student names.
- **Keep it running:** GitHub pauses scheduled jobs in a public repository after 60 days with no new commits. Each night's run also has a small **keepalive** step that switches the schedule on again through GitHub's own API, which restarts that count without a commit. If a pause ever happens anyway, the Actions page shows a button to turn it back on.
- **If App Check is ever enforced on the Realtime Database**, this public read stops working and the job fails (and emails you). Tell Claude before enforcing, so the job can be switched to a signed-in read first.

### Restoring from a copy

Only do this if the scoreboard got messed up. It replaces everything under `clubState` (scores, rounds, badges, class goals, the shared timer) with the copy.

1. Download the night's artifact you want and unzip it.
2. In Firebase Console, open **Realtime Database → Data**.
3. First save today's data: open the menu (three dots) on `clubState` and choose **Export JSON**.
4. Select `clubState`, open its menu and choose **Import JSON**. Pick the `wildcat-scoreboard-YYYY-MM-DD.json` file and confirm.
5. Reload the app on each device. Everyone sees the restored scores.

Anything coaches entered after that copy was made is lost, so pick the latest good night. To undo a restore, import the file you exported in step 3.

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

## Security checklist (manual steps)

None of these change scores, badges or the app's code paths. Copy the current rules into a safe place before any rules change, so you can paste them back.

### 1. Check the Realtime Database rules

In **Realtime Database → Rules**, make sure:

- There is no `".read": true` or `".write": true` directly under `"rules"`, and no test-mode line such as `".read": "now < 1735689600000"`.
- `clubState` `.write`, and the `coachAccess` `.read`, use the coach email list (Google sign-in, verified email), as in the block above.
- Nothing else is open to writes. Keys that aren't listed are closed by default.

Then add one guard to the `clubState` `.write` expression, so no single save can empty or replace the whole scoreboard. Put it at the end, after the email list, and change nothing else:

```diff
-      ".write": "auth != null && ... && (auth.token.email === 'COACH_EMAIL_1' || ...)"
+      ".write": "auth != null && ... && (auth.token.email === 'COACH_EMAIL_1' || ...) && newData.hasChild('rounds')"
```

Coaches can still edit scores, rounds and the shared timer as usual. What it refuses is a save that would leave `clubState` empty or without rounds. Select **Publish**, reload the app, and check a coach can still add a score. To undo it, paste the saved rules back.

### 2. App Check (blocks scripts and copycat pages)

1. In Google Cloud Console (project `wildcat-run-club`), open **Security → reCAPTCHA** and create a **Website** key. Add the domains `wildcat-run-club.web.app` and `wildcat-run-club.firebaseapp.com`.
2. In Firebase Console, open **App Check → Apps**, choose the web app, pick **reCAPTCHA Enterprise**, paste that key's ID, and save.
3. The app then needs a small code change that turns App Check on with that key. The key ID is not a secret.
4. Leave **Enforcement** off for a few days and watch **App Check → APIs → Realtime Database**: almost every request should show as verified. Then select **Enforce**. To undo it, select **Unenforce**.

### 3. Restrict the API key to the site

In Google Cloud Console, open **APIs & Services → Credentials** and select the browser key whose value starts with `AIzaSyCAMg` (often named "Browser key (auto created by Firebase)").

1. Under **Application restrictions**, choose **Websites** and add:
   - `https://wildcat-run-club.web.app/*`
   - `https://wildcat-run-club.firebaseapp.com/*` (Google sign-in uses this address)
2. Leave **API restrictions** as they are and select **Save**. Changes can take a few minutes.
3. Open the site, sign in as a coach and add a score. If the app is also opened from any other address, add that address too. To undo it, set **Application restrictions** back to **None**.

The key is meant to be in the app's code: it only says which project to use. The rules above decide who can read and write.

### 4. Coach accounts

Coaches are already limited to a set list of Google email addresses in the rules, which is stricter than allowing a whole school domain. Keep that list current: remove an address there (and its `coachAccess` entry) when someone stops coaching.

### 5. Idle sign-out

Coach View signs out by itself after 30 minutes with no taps, clicks or keys, and waits while the round timer is running. Change `COACH_IDLE_MINUTES` in `index.html` to adjust it, or set it to 0 to turn it off.

### 6. Budget alert

If the project is on the Blaze (pay as you go) plan, open **Google Cloud Console → Billing → Budgets & alerts → Create budget**. Choose the `wildcat-run-club` project, set a small amount such as $5 a month, keep the alerts at 50%, 90% and 100%, and make sure the email goes to you. On the free Spark plan there is no billing account and nothing can be charged, so no budget is needed.

## Class times (private, for the Trends page)

The "By Time of Day" card reads class start times from the database key `classTimes`. This repository is public, so the times are never written in the code.

1. In **Realtime Database → Rules**, copy the current rules into a safe place first. Then add this block inside `"rules"`, beside `"headCoach"`, and change nothing else. Select **Publish**.

   ```json
   "classTimes": {
     ".read": "auth != null && root.child('coachAccess').child(auth.uid).val() === true",
     ".write": "auth != null && root.child('headCoach').child(auth.uid).val() === true"
   },
   ```

2. In the app, signed in as Head Coach, open **More → Trends & Progress**, paste one class per line (name, start time) into the Time of Day card and select **Save Class Times**.

Coaches can read the times. Only a Head Coach can change them. To undo it, delete the `classTimes` key and put the saved rules back.
