# Setting up accounts, sharing and payments

The code is complete, but three outside services must be created first. Until you fill in `src/config.js`,
each feature shows a friendly "not set up yet" message instead of crashing.

## 0. Install the new packages (once)
    npx expo install firebase react-native-purchases @react-native-google-signin/google-signin

These include native code, so they only work in an EAS build, not Expo Go.

## 1. Firebase (sign-in and shared timetables)
1. console.firebase.google.com -> Add project.
2. Build -> Authentication -> Get started. Turn on "Email/Password" and "Google".
   For Google, note the "Web client ID" (Web SDK configuration) and paste it in `GOOGLE_WEB_CLIENT_ID`.
3. Project settings -> General -> Your apps -> add a Web app. Copy the config values into `FIREBASE` in `src/config.js`.
4. Project settings -> General -> Your apps -> add an Android app with package `com.jsoncreation.timetable`.
   Add the SHA-1 fingerprint of your signing key (shown by `npx eas-cli credentials`). Add the Play App Signing SHA-1 later,
   from Play Console -> Setup -> App signing. Google sign-in fails without these.
5. Build -> Firestore Database -> Create database (production mode). Open the Rules tab and paste the contents of `firestore.rules`.

## 2. RevenueCat (subscriptions)
1. revenuecat.com -> new project -> add an Android app (package `com.jsoncreation.timetable`).
2. Connect it to Google Play with a service account (RevenueCat shows the steps).
3. In Play Console -> Monetize -> Subscriptions: create subscription `plus` with base plans `plus-monthly` ($2) and `plus-yearly` ($16). Activate them.
   Prices for other countries convert automatically; adjust key countries by hand. Keep `year` or `annual` in the yearly product ID; the app uses it to identify yearly subscribers.
4. In RevenueCat: Products -> import the two base plans. Entitlements -> create `plus` and attach both. Offerings -> default offering
   with a Monthly and an Annual package.
5. Copy the Google public API key (starts with `goog_`) into `REVENUECAT_ANDROID_KEY`.

## 3. Play Console updates
- Upload a build to a testing track before testing purchases. Add yourself under License testers.
- Data safety: you now collect email address and name (optional accounts), user IDs, and purchase history; data is encrypted in transit
  and users can request deletion. Providers: Firebase, RevenueCat.
- Account deletion: enter your privacy page URL (section "Delete your account and data") in the Account deletion field.
- Re-upload the privacy page: edit `contact` in `src/policy.json`, run `npm run policy`, and host the new `privacy.html`.

## 4. Plus features
`PLUS_FEATURES` in `src/Paywall.js` lists the Plus benefits. App colors and animated widget frames are available to yearly subscribers; other listed features are available to Plus subscribers.
