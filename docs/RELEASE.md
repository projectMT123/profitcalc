# Releasing ProfitCalc

Everything below needs accounts that only the owner can create. Nothing here has been run yet.

## 0. Accounts and one-time setup

| Need | Where | Cost |
| --- | --- | --- |
| Expo account | expo.dev | Free |
| Apple Developer Program | developer.apple.com/programs | $99 / year |
| Google Play Console | play.google.com/console | $25 one-time |
| Public privacy policy URL | Any static host (GitHub Pages works). Publish `docs/PRIVACY.md`. | Free |

```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest init          # links the project and writes extra.eas.projectId into app config
```

Bundle id / package name are `mk.profitcalc.app` in `app.json`. Change them **before** the first
store upload if you want a different one; they cannot be changed afterwards.

## 1. In-app purchase product

Create the same product id on both stores: **`profitcalc_premium`** (see `src/features/premium/config.ts`).

**App Store Connect** → your app → Monetization → In-App Purchases → `+` → **Non-Consumable**
* Product ID `profitcalc_premium`, price tier $3.99, add a display name, description and review screenshot.
* Agreements, Tax and Banking must be completed or products will not load.

**Google Play Console** → your app → Monetize → Products → In-app products → Create
* Product ID `profitcalc_premium`, price $3.99 (Play converts local prices), activate it.
* Play only shows in-app products after an APK/AAB that includes the BILLING permission has been uploaded to a track (step 3).

## 2. Development build (needed to test purchases; Expo Go cannot)

```bash
npm run build:dev -- --platform ios       # or android
npx expo start --dev-client
```

* iOS: add a Sandbox tester in App Store Connect → Users and Access → Sandbox, sign in on the device under Settings → App Store → Sandbox account.
* Android: add your Google account under Play Console → Settings → License testing, and install the app from the internal testing track at least once.

Test checklist: buy, kill and reopen (still premium), reinstall then **Restore purchase**, airplane mode (premium stays), cancel the sheet (no error), pending/“Ask to Buy” (shows pending), refund via sandbox (premium removed on next launch).

## 3. Production builds and submission

```bash
npm run verify                 # typecheck, lint, tests
npm run build:prod             # iOS .ipa + Android .aab, build numbers auto-increment
npm run submit:prod -- --platform ios       # uploads to App Store Connect → TestFlight
npm run submit:prod -- --platform android   # uploads to the Play internal track as a draft
```

Android submit needs a Google service account key the first time; `eas submit` walks you through it
(the very first Android upload may have to be done manually in Play Console).

## 4. Store listing answers

* **App Privacy (Apple)**: “Data Not Collected”. The app has no analytics, ads or accounts. A privacy manifest is declared in `app.json`.
* **Data safety (Google)**: no data collected or shared; data is not encrypted in transit because none is transmitted; users can delete data by uninstalling.
* **Export compliance**: `ITSAppUsesNonExemptEncryption` is `false` (no custom encryption).
* **Content rating**: utility / business, no user-generated content.
* **Category**: Business (Apple), Business (Google).

## 5. Before every release

1. Bump `version` in `app.json` (build numbers are managed remotely by EAS).
2. `npm run verify` must pass.
3. If you changed the database, add a new migration in `src/data/migrations.ts` (never edit old ones).
4. Smoke-test a preview build on one iOS and one Android device, including backup → restore.
