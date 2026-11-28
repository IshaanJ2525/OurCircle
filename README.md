# OurCircle

## Host on GitHub Pages and install on your phone
1. Create a private repo, then from this folder:
       git init -b main && git add . && git commit -m "OurCircle"
       git remote add origin https://github.com/<you>/<repo>.git
       git push -u origin main
2. Repo Settings > Pages > Source: **GitHub Actions**. (Pages on a private repo needs GitHub Pro, Team or Enterprise.)
   The workflow in `.github/workflows/deploy.yml` builds and publishes on every push to `main`.
3. Firebase console > Authentication > Settings > Authorized domains: add `<you>.github.io`.
   Without this, Google sign-in fails on the live site.
4. Open `https://<you>.github.io/<repo>/` on your phone.
   - iPhone (Safari): Share > Add to Home Screen. Push needs iOS 16.4+ and must be enabled from the home-screen icon.
   - Android (Chrome): menu > Install app.
5. Optional, for push: add the web push key as repo variable `VITE_FIREBASE_VAPID_KEY` (Settings > Secrets and variables > Actions > Variables) and deploy `functions/` (see below).

Shared calendar, lists, tasks, chat/notes and card tracker for Solo, Friends and Family circles.
React + Vite + Firebase (Auth, Firestore offline cache), packaged for iOS and Android with Capacitor.

## Run on the web
    npm install
    npm run dev          # http://localhost:3000
    npm run lint         # type check
    npm run test:functions

## Push notifications (reminders, new tasks, chat)
1. Use your own Firebase project (replace `firebase-applet-config.json`, and the database id in
   `functions/index.js` and `firebase.json` if you use the default database, then `(default)`).
2. Console > Project settings > Cloud Messaging > Web Push certificates: generate a key pair,
   put it in `.env.local` as `VITE_FIREBASE_VAPID_KEY`.
3. Deploy (Functions need the Blaze plan):
       cd functions && npm install && cd ..
       npx firebase deploy --only firestore,functions
Devices register when the user taps Enable in Settings or Lists, and unregister on sign out.

## iOS and Android
    npx cap add android && npx cap add ios      # once
    npm run native:android                      # builds web, syncs, opens Android Studio
    npm run native:ios                          # needs a Mac with Xcode
- Android push: add `google-services.json` from your Firebase Android app to `android/app/`.
- iOS push: add `GoogleService-Info.plist`, upload an APNs key to Firebase, and follow Capacitor's
  "Push Notifications > iOS" FCM steps so the plugin returns FCM tokens.
- Google sign-in is hidden in the native shell (popup login is blocked in webviews). Email and
  password works. Add `@capacitor-firebase/authentication` to bring Google back.
