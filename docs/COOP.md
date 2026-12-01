# Co-op

Up to four players, in any mode (campaign, voyage, watch, boss rush). Two ways to connect:

| | **Sa bahay** (offline) | **Online** |
|---|---|---|
| Where | Phones on the same Wi-Fi or one phone's hotspot | Anywhere with internet |
| Needs | The installed app (EAS build) | A relay server you host (see below) |
| Works in Expo Go / web | No | Yes |
| Joining | Pick a crew the phone finds, or type the host's island number | Type the host's four-letter room code |

## Playing

1. Everyone picks a hero and weapon. The host goes through the mode they want (for the campaign, the
   island on the map), then taps **CO-OP**. Joiners tap **SAMAHAN** on the title screen instead.
2. Choose **SA BAHAY · WI-FI** or **ONLINE**.
3. The host taps **HOST A GAME**. On Wi-Fi it shows an **island number**; online it shows a **room code**.
4. The others tap **JOIN A GAME**. On Wi-Fi the phone lists nearby crews by itself (or type the number);
   online, type the room code.
5. The host taps **SET SAIL TOGETHER** once at least two are aboard.

Everyone brings their own hero, weapon and tindahan upgrades, and banks their own barya and rewards
from the run on their own phone.

Rules in co-op: creatures chase the nearest hero; a fallen hero is lifted by a teammate standing beside
them for 2 seconds (and wakes on the next island anyway); Amihan's ultimate lifts everyone at once; each
player chooses their own blessing; anyone can board the balangay once nobody is still choosing. Creatures
get +60% health and +2 per wave per extra player. Pausing does not stop the world. The run ends when
every hero is down.

## Hosting the online relay

Online co-op goes through `server/relay.mjs`, a small Node program that forwards messages between a
room's host and its players. It never runs the game; the host phone does.

```bash
cd server
npm install
npm start            # listens on $PORT, default 8080
```

Deploy it anywhere that runs Node 18+ and allows WebSockets (Render, Fly.io, Railway, a small VPS). A
plain HTTP GET on the root returns a health line. Then either:

- build the app with the address baked in: `EXPO_PUBLIC_RELAY_URL=wss://your-relay.example.com`
  (in `eas.json` env or your shell), or
- type the address into the **SERVER** field on the ONLINE tab (it is remembered on the phone).

Use `wss://` (TLS) for a deployed relay; `ws://` works on a local network for testing.

## How it works

- `src/net/link.ts`: `HostLink` and `ClientLink`. The host runs the engine; joiners send controls
  (`input`, including the ultimate), blessing choices and dialogue taps, and draw the world the host
  sends (`state`, about 30 a second). Players bring their `Loadout` in `hello`.
- `src/net/tcp.native.ts` / `tcp.ts`: Wi-Fi sockets from `react-native-tcp-socket` (port 47321), loaded
  only when the native module exists.
- `src/net/relay.ts`: online transport. It presents relay WebSockets as the same socket interface, so
  `HostLink` and `ClientLink` are unchanged; the room code takes the place of the address.
- Finding Wi-Fi games: the joiner knocks on the game's port at every address on its subnet (32 at a time,
  0.9 s timeout) and sends `probe`; a host answers `here` with its hero, crew size and whether it is open.
- `src/net/protocol.ts`: message types, newline-delimited JSON, `PROTOCOL_VERSION` (4). Version 4 sends
  the `state` world inline as JSON (`HostLink.sendState`) rather than as an escaped string, and slims
  shots to what joiners draw: a busy four-player frame went from up to 82 KB to about 60 KB through
  the relay, and the average from 16 KB to 11 KB.
- The relay accepts messages up to 256 KB, pings every connection every 15 s (`HEARTBEAT_MS`) and closes
  ones that stop answering, so a phone that drops off the network frees its room code. On shutdown it
  closes every connection, so phones hear at once. A host that loses the relay is told ("Lost the online
  server"), once.
- `src/net/snapshot.ts`: encodes the `Game` for the wire; joiners blend between the last two snapshots
  (`blendGame`) so 30 updates a second draw smoothly at 60 fps.
- `src/screens/CoopScreen.tsx`: the lobby.

## Troubleshooting

- "Could not reach" on Wi-Fi: both phones must be on the same network; some routers isolate devices
  (guest Wi-Fi). Use a phone hotspot instead, or play online.
- "No game with that code": check the four letters on the host phone; codes last as long as the host
  stays in the lobby or game.
- "Different version": every player needs the same build.

## Known risks / not done yet

- **Wi-Fi co-op on real phones is untested.** `expo-doctor` reports `react-native-tcp-socket` as
  untested on React Native's New Architecture, which SDK 57 always uses. It relies on the legacy
  native-module interop. If Wi-Fi co-op fails on a device, online co-op (which uses only built-in
  WebSockets) still works, including over a relay on the same home network.
- Verified so far: simulations, a localhost test of the real Wi-Fi link code (Node `net` in place of the
  native module), and `tests/integration/coop.test.js`, which runs on every push: the real relay and the
  app's links end to end.
- **Redeploy the relay** after updating to protocol 4: an older relay refuses frames over 64 KB, which
  busy fights can still reach.
