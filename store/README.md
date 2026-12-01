# Google Play: connecting the pipeline

The CI workflow (`.github/workflows/ci-cd.yml`) builds a store bundle and submits it to Google
Play's **internal testing** track as a **draft** on every push to `main`, but only once a
`GOOGLE_SERVICE_ACCOUNT_JSON` secret exists on the GitHub repository. Until then that job is
skipped and everything else (checks, over-the-air updates, test APKs) runs as usual.

This is the one-time setup. Steps follow Expo's guide to
[submitting to Google Play](https://docs.expo.dev/submit/android/) and
[creating a Google Service Account](https://github.com/expo/fyi/blob/main/creating-google-service-account.md).

## What you need first

- A [Google Play Developer account](https://play.google.com/apps/publish/signup/).
- The app created in the Play Console (**Create app**), package name `com.rylsherdamz.maharlika`
  (from `app.json`).
- The `EXPO_TOKEN` repository secret, which the workflows already use
  (expo.dev > Settings > Access tokens).

No manual first upload is needed: per Expo's docs, the first `eas submit` creates the app's first
release on the internal testing track.

## 1. Create the service account key (Google Cloud)

1. Create a Google Cloud project at <https://console.cloud.google.com/projectcreate> (or use one
   you have).
2. Go to **IAM & Admin > Service Accounts**
   (<https://console.cloud.google.com/iam-admin/serviceaccounts>) and click
   **Create Service Account**. Give it a name that says it is for the Play Console, then
   **Create and close**. It needs no Google Cloud role.
3. Copy the service account's **email address**; the Play Console step needs it.
4. On the account, choose **Manage keys > Add key > Create new key > JSON**. A `.json` file
   downloads. This file is the secret: never commit it (`google-service-account.json` is already
   in `.gitignore`).
5. Enable the **Google Play Android Developer API**:
   <https://console.cloud.google.com/apis/library/androidpublisher.googleapis.com> > **Enable**.

## 2. Give it access to the app (Google Play Console)

1. **Users and permissions** (<https://play.google.com/console/users-and-permissions>) >
   **Invite new users**.
2. Enter the service account email. On **App permissions**, add Maharlika.
3. Tick:
   - App access: *View app information (read-only)*
   - Draft apps: *Edit and delete draft apps*
   - Releases: *Release to production, exclude devices, and use Play App Signing*;
     *Release apps to testing tracks*; *Manage testing tracks and edit tester lists*
   - Store presence: *Manage store presence*

   It does not need Admin, financial data, orders or reviews.
4. **Invite user**.

## 3. Hand the key to GitHub

Repository > **Settings > Secrets and variables > Actions > New repository secret**:

- Name: `GOOGLE_SERVICE_ACCOUNT_JSON`
- Value: the whole contents of the downloaded `.json` file, pasted as is.

The workflow writes it to `google-service-account.json` inside the job (where
`eas.json`'s `submit.production.android.serviceAccountKeyPath` points), checks that it is a
service-account key, and deletes it when the job ends.

## What happens on the next push to `main`

1. The checks run (typecheck, lint, tests).
2. The JavaScript update goes out on the `production` and `preview` channels.
3. A test APK is queued on EAS (link in the run summary).
4. A store build (`.aab`, version code bumped by EAS) is queued with `--auto-submit`, and EAS
   Submit uploads it to the **internal** track with `releaseStatus: draft` (`eas.json`).

Builds are queued, not awaited: follow them on expo.dev. Each one uses a build from the EAS
monthly quota.

A draft is not sent to testers until you roll it out from the Play Console. For a new app, Play
also keeps it in draft until the store listing and setup tasks (content rating, data safety,
target audience and so on) are complete. To have releases reach internal testers on their own
once the app is set up, change `releaseStatus` in `eas.json` to `completed`.

## Submitting by hand instead

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest submit --platform android --profile production
```

with `google-service-account.json` in the project root (or the key uploaded to Expo with
`npx eas-cli@latest credentials --platform android`).
