# Co-op (same house, phones only)

Up to four phones on the same Wi-Fi (or one phone's hotspot). No internet, no server.

## Playing
1. Everyone installs the app built with EAS (`npx eas-cli@latest build -p android --profile preview`).
   Co-op does **not** work in Expo Go or the web build (they lack the TCP native module).
2. Each player picks a hero, then taps **CO-OP**.
3. One phone taps **HOST A GAME** and shows its **island number** (the last part of its Wi-Fi address, e.g. `23`).
4. The others tap **JOIN A GAME**. The phone searches the Wi-Fi and lists the crews it finds; tap one to board.
   If nothing shows up, type the host's number (or a full address) and tap **JOIN**.
5. The host taps **SET SAIL TOGETHER** once at least two are aboard.

Rules in co-op: creatures chase the nearest hero; a fallen hero is lifted by a teammate standing beside
them for 2 seconds (and wakes on the next island anyway); each player chooses their own blessing; anyone
can board the balangay once nobody is still choosing. Enemies get +60% health and +2 per wave per extra player.
Pausing does not stop the world. The run ends when every hero is down.

## How it works
- `src/net/link.ts`: `HostLink` (TCP server, port 47321) and `ClientLink`. The host runs the engine; joiners
  send controls (`input`, `choose`, `advance`) and draw the world the host sends (`state`, ~30 per second).
- Finding games: the joiner opens a short connection to every address on its subnet (`.1`-`.254`, 32 at a
  time, 0.9 s timeout) and sends `probe`; a host answers `here` with its hero, player count and whether it is
  still open. No extra native module or broadcast permission needed.
- `src/net/protocol.ts`: message types, newline-delimited JSON, `PROTOCOL_VERSION`.
- `src/net/snapshot.ts`: encodes the `Game` for the wire (hero defs as ids, map by room name, rounded numbers).
  Joiners blend between the last two snapshots (`blendGame`) so 30 updates a second draw smoothly at 60 fps.
- `src/net/tcp.native.ts` / `tcp.ts`: loads `react-native-tcp-socket` only when its native module exists.
- `src/screens/CoopScreen.tsx`: the lobby. `src/game/engine.ts`: `heroes[]`, `playerLeft`, revives.

## Troubleshooting
- "Could not reach": both phones must be on the same network; some routers isolate clients (guest Wi-Fi).
  Use a phone hotspot instead.
- "Different version": every phone needs the same build.

## Not done yet / ideas
- Not yet tested on real devices: verified with simulations and a localhost test of the real link code.
