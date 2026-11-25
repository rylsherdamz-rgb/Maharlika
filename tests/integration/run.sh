#!/bin/sh
# Integration tests: whole runs played by a bot, the save file against its storage, and online
# co-op through the real relay server. Each file runs in its own process (the save is a singleton).
set -e
cd "$(dirname "$0")/../.."
sh tests/build.sh
# the relay has its own dependencies (ws 8); install them once if they are missing
[ -d server/node_modules/ws ] || npm ci --prefix server --no-audit --no-fund >/dev/null
status=0
for t in tests/integration/*.test.js; do
  node "$t" || status=1
done
exit $status
