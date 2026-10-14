#!/bin/sh
# Headless engine tests: compile the game logic to plain JS (in .sim/), then run the checks.
set -e
cd "$(dirname "$0")/../.."
npx tsc --ignoreConfig --outDir .sim --module commonjs --target es2020 --resolveJsonModule \
  --esModuleInterop --skipLibCheck --types node --rootDir src src/game/engine.ts >/dev/null 2>&1 || true
cp src/game/rooms.json .sim/game/
node tests/engine/features.js
