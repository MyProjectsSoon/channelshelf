# YouTube Shelf test plan

Run before each deploy. Tick an item only when it was actually checked, and write down how.
`[x]` = verified, `[ ]` = not yet verified (the reason is noted).

Last run: 2026-12-01, on Windows 11 with Node 20.18.0. Demo checks used the local dev server in a desktop browser.

## 1. Automated

- [x] `npm test`: 7/7 pass (`src/sync/diff.test.ts`: initial import, new-channel prompt, unsubscribe,
      empty-response guard, re-subscribe, renamed titles/thumbnails, uploads playlist id).
- [x] `npm run typecheck`: no errors.
- [x] `npm run build`: builds `dist/` with the service worker and manifest.
- [x] CI: `.github/workflows/test.yml` runs `npm test` and `npm run build` on every push to `main`
      (first run 46718678157 passed in 1m43s on 2026-12-01).

## 2. Demo mode (no Google account)

- [x] "Try the demo" on the sign-in screen opens Home with 12 channels, all "without a category", and **no** prompt
      (the first import doesn't prompt).
- [x] Create a category from Home ("Tech"): it appears on Home and in the sidebar.
- [x] Settings → "Simulate a new subscription": the "New subscription" prompt appears for the new channel.
- [x] In the prompt, pick a category and Save: the prompt closes and the channel shows in that category.
- [x] A channel can be in several categories: picking Tech + Hobbies gives Tech 2 channels and Hobbies 1.
- [x] "Later" closes the prompt and the channel moves to "without a category" (13 uncategorized after the run).
- [x] The category feed (`/c/:id`) lists recent videos from the category's channels, newest first.
- [x] All channels → "No category" filter (`/channels?filter=none`) lists exactly the uncategorized channels after a full reload,
      so the data persists in localStorage.
- [x] No errors in the browser console during the run.
- [x] Delete a category (category page trash button): it disappears at once and a toast offers Undo; Undo brings it back
      with the same position and the channel that had it (2026-12-14, demo, desktop browser).
- [x] Delete a folder with two categories, then Ctrl+Z: the folder and both categories inside it come back (2026-12-14).
- [x] Drag and drop with the mouse (2026-12-14, demo, 1280 px): a Home card into a folder, a sidebar category out of a
      folder, a channel from All channels onto a sidebar category, Settings rows by the handle. Each shows a toast; no navigation.
- [x] Keyboard drag on Home: Space, ArrowRight, Space reorders; Space, ArrowDown, Space moves a card into the folder below.
- [x] Phone width (375 px), simulated touch events: a quick swipe on a channel scrolls and does not start a drag; a 350 ms
      press then move shows the "Drop on a category" tray, and dropping adds the channel. Press-and-drag reorders Home cards.
      *Real Android Chrome not checked: needs a phone.*
- [x] Inline rename: double-click a category title, type, Enter. "/" opens the channel search; Esc clears it.
- [ ] Rename by tapping the title on a real touch screen. *Not verified on a device.*
- [ ] Recolor a category (Settings). *Not verified.*

## 3. Real account (Firebase + YouTube)

- [x] Sign in with Google on localhost; the first sync imports all subscriptions without prompting
      (2026-11-25: 134 channels imported, after the Firestore rules were published and YouTube Data API v3 was turned on).
- [ ] Sign in with Google on https://shelf-b52dc.web.app. *Not verified: it needs the owner's Google sign-in.*
- [ ] Subscribe to a new channel on YouTube, then open the app or press "Check for new subscriptions": the prompt appears.
      *Not verified with a real account.*
- [ ] Unsubscribe on YouTube: the channel is marked "Unsubscribed" and keeps its categories (covered only by unit tests).
- [ ] After about 1 hour the **Reconnect** banner shows; clicking it signs in again and syncing resumes. *Not verified.*
- [ ] Categories made on PC show up on the phone (Firestore sync between devices). *Not verified.*
- [ ] Firestore permission error: with the rules missing, pages show "Firestore refused access…" instead of loading forever.
      *Code path added 2026-11-24; not seen in the browser because the rules were published before a reload.*

## 4. Deployment and install

- [x] https://shelf-b52dc.web.app returns 200; `/manifest.webmanifest`, `/sw.js` and the deep link `/channels` return 200
      (the single-page-app rewrite works), and `/__/auth/handler` returns 200 (needed for Android sign-in).
- [ ] Install on PC Chrome (address-bar install icon). *Not verified.*
- [ ] Install on Android Chrome (⋮ → Install app) and sign in. *Not verified: needs the owner's phone.*
- [ ] Notifications: with the app open in the background, a new subscription shows a notification. *Not verified.*

## Known small issues found during the run

- Home says "1 categories" (plural) when there is exactly one category.
