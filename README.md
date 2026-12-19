# TimerScheduler (by Hyspa)

React Native (Expo) app with a small native Android module for alarms, the home screen widget and permission helpers.

## Set up on a PC
1. Install Node.js LTS.
2. In this folder run:  `npm install`
   then the extra packages: `npx expo install firebase react-native-purchases @react-native-google-signin/google-signin`
   (accounts, sharing and payments need services set up first: see `SETUP.md`)
3. Log in to Expo:  `npx eas-cli login`  then  `npx eas-cli whoami`
4. Link the project to your Expo account (creates the project id in app.json):  `npx eas-cli init`

## Signing key (keep it private)
Put your key file (`.jks`) in this folder and copy `credentials.example.json` to `credentials.json`, then fill in the real file name, passwords and alias.
Both files are ignored by git. Without them, change `credentialsSource` to `remote` in `eas.json` and let EAS manage the key.

## Builds
- Test APK:      `npx eas-cli build -p android --profile preview`
- Play bundle:   `npx eas-cli build -p android --profile production`

## Privacy policy
Edit `src/policy.json` (set your email in `contact`), then run `npm run policy` to create `privacy.html` for hosting.
The same text is shown inside the app (More tab).

## Folder map
- `App.js` tabs and global effects
- `src/screens` Today, Timetable, Tasks, Settings, More, AddClass, Splash, Help
- `src/data.js` storage and all planning logic
- `src/alarms.js` scheduling (alarms, notifications, widget data)
- `src/Coach.js`, `PlanCard.js`, `Results.js`, `Lessons.js` learning mode
- `modules/timer-alarm` native Android module (Kotlin)

- `src/auth.js`, `AuthScreen.js` sign-in (Google and email), skippable
- `src/share.js`, `ShareScreen.js` share a timetable with a code
- `src/billing.js`, `Paywall.js` Plus subscription (Google Play Billing through RevenueCat)
- `firestore.rules` security rules for shared timetables
