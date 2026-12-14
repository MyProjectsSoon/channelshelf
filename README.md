# YouTube Shelf

Sort your YouTube subscriptions into categories, on PC and on Android, as an installable web app.

**Live app:** <https://shelf-b52dc.web.app>. Open it in Chrome and install it from the address bar (PC) or ⋮ → Install app (Android).

- **Asks about every new subscription.** YouTube Shelf reads your subscription list when you open it,
  every 5 minutes while it's open, and whenever you switch back to it. Each newly found channel brings
  up a "Which categories?" prompt. A channel can go in several categories.
- **A video feed for each category.** It shows the latest uploads from just the channels in that category.
- **Folders.** Group categories into folders (one level). A folder has its own feed combining its categories.
- **Emoji or color.** Give each category an emoji or a color (Settings → Categories, tap the icon).
- **Display modes.** System, Light, Dark, Black (for OLED phones) and Sepia (Settings → Appearance), per device.
- **Notifications.** If the app is open in the background, you get a notification about a new subscription.
- **Syncs between devices.** Categories are stored in Firebase Firestore, so your PC and phone show the same thing.
- **Demo mode.** You can try everything without a Google account, using fake channels.

> YouTube doesn't tell other apps when you press Subscribe. That's why YouTube Shelf compares your
> subscription list instead. The prompt appears the next time YouTube Shelf is open or checks again,
> not at the moment you subscribe in the YouTube app.

## Run it on your computer

1. Install **Node.js LTS** from <https://nodejs.org> (one time only).
2. Unzip the `channelshelf` folder (for example onto your Desktop).
3. Double-click the launcher for your system:
   - Windows: **Start YouTube Shelf.bat**
   - Mac: **Start YouTube Shelf.command** (the first time, right-click it → Open)
   - Linux: **start-channelshelf.sh**
4. The first run installs dependencies (about a minute). Then the app opens in your browser at `http://localhost:5173`.
   Keep the launcher window open while you use the app, and close it to stop.

**Try the demo** works straight away. To use your real YouTube account, do the one-time setup below and put your
keys in a `.env` file. To use the app on your Android phone too, it has to be put online (step 5 below).

## Try it locally

```bash
npm install
npm run dev
```

Open the address it prints and click **Try the demo**. To test the "new subscription" prompt, go to
**Settings → Simulate a new subscription**.

## One-time setup (real YouTube account)

1. **Firebase project:** go to <https://console.firebase.google.com>, click **Add project**, then add a **Web app**.
   Copy `.env.example` to `.env` and fill it in from the web app's config.
2. **Sign-in:** in Firebase, open **Authentication → Sign-in method** and turn on **Google**.
3. **YouTube API:** open <https://console.cloud.google.com> and select the same project.
   - Go to **APIs & Services → Library** and turn on **YouTube Data API v3**.
   - Go to **OAuth consent screen**. Choose External and leave it in *Testing*. Add your Gmail address under **Test users**.
     Under **Scopes**, add `.../auth/youtube.readonly`.
4. **Database:** in Firebase, go to **Firestore Database → Create database** (production mode). Then deploy the rules:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add        # pick your project
   firebase deploy --only firestore:rules
   ```
5. **Put it online:**
   ```bash
   npm run deploy
   ```
   Open `https://<project-id>.web.app` on your PC and on your phone.
   - On Android Chrome: tap ⋮, then **Add to Home screen** / **Install app**.
   - On PC Chrome: click the install icon in the address bar.

**Tip for Android sign-in:** set `VITE_FIREBASE_AUTH_DOMAIN=<project-id>.web.app`, the same domain the app is
hosted on, and redeploy. Then in Cloud Console, go to **Credentials → OAuth client (Web client)** and add
`https://<project-id>.web.app/__/auth/handler` to the authorized redirect URIs.

## Notes and limits

- **Re-signing in.** The Google access token lasts about 1 hour. After that you see a **Reconnect** banner
  and need to sign in again before new subscriptions can be detected. Your categories stay available
  the whole time.
- **No notifications when closed.** Notifications only work while the app or tab is open, even if it's in the background.
- **Quota.** One check of 300 subscriptions costs about 6 units. A feed for a category with 30 channels costs about 30 units.
  The free daily limit is 10,000 units.
- **Unsubscribed channels.** If you unsubscribe on YouTube, the channel is marked "Unsubscribed" and keeps its categories.
  If you subscribe again later, it goes straight back into them.

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm test` | Unit tests (subscription diff, folders, organize/undo, drag-and-drop rules) |
| `npm run build` | Type check + production build into `dist/` |

Code map:
- `src/sync/diff.ts`: works out what's new, gone, or renamed.
- `src/data/DataContext.tsx`: the sync loop.
- `src/components/CategoryPrompt.tsx`: the new-subscription prompt.
- `src/data/useCategoryFeed.ts`: category feeds.
- `src/data/firestoreStore.ts`: cloud storage.
- `src/data/localStore.ts`: browser-only storage used by the demo.
