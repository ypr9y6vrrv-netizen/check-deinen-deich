#!/usr/bin/env bash
# Startet den Battle-Server (Freunde, Open World, Rennen) – macOS und Linux.
# Aufruf: ./start-server.sh [1|2|3]   1 = WLAN/Tailscale (Standard), 2 = Internet (Cloudflare), 3 = Internet (Tailscale Funnel)
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js fehlt. Bitte von https://nodejs.org installieren (Version 18 oder neuer)."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Erster Start: Pakete werden installiert ..."
  npm install
fi

echo "Spiel wird gebaut ..."
npm run build

MODUS="${1:-}"
if [ -z "$MODUS" ]; then
  echo
  echo "Wie sollen deine Freunde verbinden?"
  echo "  1 = im selben WLAN oder ueber Tailscale (Standard)"
  echo "  2 = ueber das Internet (Cloudflare-Tunnel, kein Konto noetig)"
  echo "  3 = ueber das Internet (Tailscale Funnel, feste Adresse)"
  read -r -p "Auswahl [1]: " MODUS
fi

case "$MODUS" in
  2) exec node server/battle-server.mjs --tunnel ;;
  3) exec node server/battle-server.mjs --funnel ;;
  *) exec node server/battle-server.mjs ;;
esac
