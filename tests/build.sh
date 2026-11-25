#!/bin/sh
# Compile the game logic, the save file and the co-op code to plain JS in .sim/ for the headless
# tests. A compile error stops the tests: they never run against a stale build.
set -e
cd "$(dirname "$0")/.."
rm -rf .sim
npx tsc --ignoreConfig --outDir .sim --module commonjs --target es2020 --resolveJsonModule \
  --esModuleInterop --skipLibCheck --types node --rootDir src \
  src/game/engine.ts src/save.ts src/net/link.ts src/net/relay.ts src/net/snapshot.ts
cp -f src/game/rooms.json .sim/game/
