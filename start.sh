#!/usr/bin/env bash
# Weltfahrt-Server starten (macOS/Linux). Am Ende steht EIN Link – den schickst du deinen Freunden.
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js fehlt (Version 18 oder neuer): https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm install || exit 1
npm run build || exit 1
exec node server/battle-server.mjs --funnel "$@"
