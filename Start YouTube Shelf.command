#!/usr/bin/env bash
# Starts YouTube Shelf locally and opens it in your browser. Close this window (or Ctrl+C) to stop.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install the LTS version from https://nodejs.org, then run this again."
  (command -v xdg-open >/dev/null && xdg-open https://nodejs.org) || (command -v open >/dev/null && open https://nodejs.org)
  read -r -p "Press Enter to close." _
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "First run: installing dependencies, this takes a minute..."
  npm install || { read -r -p "Install failed. Press Enter to close." _; exit 1; }
fi
echo "Starting YouTube Shelf. Keep this window open while you use the app."
npm run dev -- --open
