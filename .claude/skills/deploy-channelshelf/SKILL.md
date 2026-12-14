---
name: deploy-channelshelf
description: Test, build and deploy YouTube Shelf to Firebase Hosting (project shelf-b52dc). Use when asked to deploy, publish or release YouTube Shelf, or to update the live site.
---

# Deploy YouTube Shelf

Deploying changes the live site at https://shelf-b52dc.web.app. Confirm with the user before running the deploy step.

1. Check `.env` exists and has all four `VITE_FIREBASE_*` values (do not print them).
   `VITE_FIREBASE_AUTH_DOMAIN` should be `shelf-b52dc.web.app`.
2. `npm test`: all tests must pass.
3. `npm run build`: the typecheck and Vite build must succeed.
4. Check the Firebase login: `firebase login:list`. If no account is listed, ask the user to run `firebase login` (interactive).
   On Windows PowerShell, call `& "$env:APPDATA\npm\firebase.cmd"` instead of `firebase`.
5. Deploy: `firebase deploy --project shelf-b52dc` (or `--only hosting` when the rules did not change).
6. Verify: `curl -sI https://shelf-b52dc.web.app` returns 200, then report the Hosting URL.
   Installed copies of the app pick up the new version on their next launch or two (the service worker uses autoUpdate).
