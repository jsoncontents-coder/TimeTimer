# Polar card payments: setup

What this adds: a "Pay by card online" option on the Plus screen. Customers pay on Polar's secure page in the browser.
A small backend (the `backend/` folder) confirms the payment and turns Plus on for that user's account.
Existing Google Play billing code is untouched.

## IMPORTANT: Google Play rules
Google Play requires Google Play Billing for digital subscriptions sold inside apps on Play. External payment links are only
allowed in certain markets and programs (US, UK, EEA at the time of writing), with enrollment in Play Console and a fee.
So this feature is OFF in the Play build. It only turns on in the `direct` build (an APK you share yourself, such as from your website).
Do NOT set EXPO_PUBLIC_POLAR_BACKEND_URL for the `production` profile unless you have enrolled in the right Play program.

## 1. Polar (sandbox first)
1. Create an account at sandbox.polar.sh and an organization.
2. Create two recurring products: Monthly = $2 / month, Yearly = $16 / year. Copy both product IDs.
3. Settings -> create an Organization Access Token.
4. Settings -> Webhooks -> add endpoint `https://YOUR-BACKEND.onrender.com/webhook`, format Raw,
   events: subscription.created, subscription.active, subscription.updated, subscription.canceled,
   subscription.uncanceled, subscription.revoked. Copy the secret.
5. Later, repeat in production (polar.sh): connect your payout bank account and pass the organization review.

## 2. Backend on Render
1. Put the `backend/` folder in a GitHub repo (it must have its own package.json at the repo root, or set Root Directory = backend on Render).
2. Render -> New Web Service. Build: `npm install`. Start: `npm start`.
3. Environment variables: copy every key from `backend/.env.example` and fill it in.
   FIREBASE_SERVICE_ACCOUNT: Firebase console -> Project settings -> Service accounts -> Generate new private key; paste the JSON on one line.
4. Open `https://YOUR-BACKEND.onrender.com/health`. It should say ok.
   (Free Render instances sleep. Use a paid instance for real customers so webhooks and checkout are not delayed.)

## 3. Firebase
Open Firestore -> Rules and paste the new `firestore.rules` (it adds a read-only `plus` rule), then Publish.

## 4. App
1. In `eas.json`, profile `direct`, replace `https://YOUR-BACKEND.onrender.com` with your real backend URL.
2. Build: `npx eas-cli build -p android --profile direct`
3. Install the APK, create an account, open More -> TimerScheduler Plus. You should see "Or pay by card online".
4. Sandbox test: pay with Polar's sandbox test card, return to the app. Plus turns on within a minute.

## 5. Going live
Switch `POLAR_SERVER=production`, use production token, product IDs and webhook secret. Test with a small real payment, then withdraw
after the 7-day hold (see Polar Finance -> Payouts).
