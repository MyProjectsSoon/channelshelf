# YouTube Shelf

Installable web app (PWA) that sorts the user's YouTube subscriptions into categories, for PC and Android Chrome.
React 18 + Vite 5 + TypeScript, Firebase Auth (Google, `youtube.readonly` scope) and Firestore. Hosted on Firebase Hosting.

- Live: https://shelf-b52dc.web.app (Firebase project `shelf-b52dc`, see `.firebaserc`)
- Repo: https://github.com/MyProjectsSoon/channelshelf (private, branch `main`)

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Vite dev server on http://localhost:5173 (`-- --open` opens the browser) |
| `npm test` | Vitest unit tests (`src/**/*.test.ts`: sync diff, folders, organize/undo, drag-and-drop rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Typecheck + production build into `dist/` (includes the service worker) |
| `npm run deploy` | Build, then `firebase deploy` (Firestore rules + Hosting) |

Run `npm test` and `npm run build` before deploying. `TEST_PLAN.md` lists the manual checks.

## How it works

- **Sign-in** (`src/auth/AuthContext.tsx`): Google popup, falling back to redirect when popups are blocked. The YouTube
  access token lasts about 1 hour and is kept in localStorage for 55 minutes. After that the app shows a **Reconnect**
  banner; categories stay readable.
- **Demo mode**: "Try the demo" uses `src/demo/mockYouTube.ts` and `src/data/localStore.ts` (browser-only storage).
  It works without Firebase config. Settings → "Simulate a new subscription" exercises the prompt.
- **Sync loop** (`src/data/DataContext.tsx`): fetches all subscriptions on load, every 5 minutes, and when the tab becomes
  visible again (at least 60 s apart). `src/sync/diff.ts` decides what is new, removed or renamed. The first sync imports
  everything as "uncategorized" without prompting; later new channels get status `new` and appear in
  `src/components/CategoryPrompt.tsx`. A channel can belong to several categories.
- **Folders** (`src/data/folders.ts`, `src/pages/Folder.tsx`): one level only. A category has an optional `folderId`;
  a folder page shows the combined feed of its categories. Deleting a folder moves its categories back to the top level.
- **Drag and drop** (`src/dnd/`, @dnd-kit): one `DndContext` in `Layout`. `src/dnd/model.ts` (pure, tested) says what can
  be dropped where; ids are prefixed by area (`home:cat:<id>`, `side:folder:<id>`). Reorder categories/folders, move a
  category into or out of a folder (Home, sidebar, Settings, folder page), drop a channel on a sidebar category (phones get
  a drop tray). Mouse: 6 px move; touch: 250 ms press; keyboard: Space, arrows, Space.
- **Undo** (`src/data/useOrganize.ts`, `src/data/organize.ts`, `src/components/Toast.tsx`): deletes and moves happen at
  once and show a toast with Undo (Ctrl/Cmd+Z works too). Snapshots restore categories/folders with the same id, order
  and channel memberships via `Store.restoreCategory` / `restoreFolder`.
- **Category look** (`src/components/CategoryIcon.tsx`): each category shows either its `emoji` or its `color` dot.
- **Display modes** (`src/theme.ts`): System, Light, Dark (Nord), Black, Warm (id `sepia`), saved per device in localStorage and applied as
  `data-theme` on `<html>` before the first render. Colors live in CSS variables in `src/styles.css`.
- **Storage** (`src/data/firestoreStore.ts`): Firestore under `users/{uid}/categories`, `users/{uid}/folders`,
  `users/{uid}/channels` and `users/{uid}/meta/sync`. `firestore.rules` allows each user only their own subtree. Listener errors set
  `loadError`, which pages show in place of "Loading…".
- **Feeds** (`src/data/useCategoryFeed.ts`): latest uploads per channel's uploads playlist, cached 15 minutes in memory
  and sessionStorage. Costs about 1 quota unit per channel (the daily limit is 10,000).
- **Notifications** (`src/notify.ts`, `public/sw-notify.js`): only while the app is open, including in the background.
  There is no push server.

## Conventions

- Never commit `.env` (it holds the Firebase web config). `.env.example` lists the keys:
  `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN` (set to `shelf-b52dc.web.app` for Android sign-in),
  `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
- Keep `diff.ts` pure and covered by tests. Add a test case for any change to sync rules.
- All storage goes through the `Store` interface (`src/data/store.ts`) so demo and Firestore behave the same.
- The YouTube scope is read-only. The app must never subscribe or unsubscribe.

## Windows notes (this machine)

- The `firebase` command is installed globally. In PowerShell call `& "$env:APPDATA\npm\firebase.cmd"`, because
  PowerShell blocks the `.ps1` shim.
- The project lives in OneDrive. `node_modules` and `dist` are large, so pause sync if OneDrive slows down.

## Google Cloud / Firebase setup already done

Firestore created; rules published; Google sign-in turned on; YouTube Data API v3 turned on; the OAuth consent screen is
in Testing with the owner as a test user. The OAuth Web client allows `https://shelf-b52dc.web.app` and the redirect
`https://shelf-b52dc.web.app/__/auth/handler`.
