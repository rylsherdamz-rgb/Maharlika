#!/bin/sh
# Headless engine tests: compile the game logic to plain JS (in .sim/), then run the checks.
set -e
cd "$(dirname "$0")/../.."
sh tests/build.sh
node tests/engine/features.js
