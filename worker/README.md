# Push sender (free, no card)
1. Firebase console > Project settings > Service accounts > Generate new private key (downloads a .json).
2. dash.cloudflare.com > Workers & Pages > Create > Worker. Paste `index.js`, Deploy.
3. Worker > Settings > Variables and secrets > add secret `SA` = the full contents of that .json file.
4. Copy the worker URL into `pushUrl` in `firebase-config.js`, commit.
5. On each phone: More > Settings > Enable notifications.

## Apple Pay auto-add (optional)
Needs the worker above. In the app: More > Settings > Auto-add Apple Pay payments, then follow the 4 steps shown.
Also publish the updated `firestore.rules` (adds the `hooks` collection). Only Apple Pay payments are caught, not other payment methods.
