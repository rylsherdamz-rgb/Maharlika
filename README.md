# MAHARLIKA: Ang Gabi ng Bakunawa

A pixel-art action roguelike for Android, built with React Native (Expo), set in a
Philippines that was never colonized.

> In 1521 Lapulapu turned back Magellan at Mactan, and in this history no one ever came back.
> Five centuries later the free islands of **Maharlika** face the **Bakunawa**, the sea serpent
> of Visayan myth that swallowed six of Bathala's seven moons and has risen for the last one.
> Haliya, the masked Bicolano goddess of moonlight, calls four maharlika to sail the islands and
> hold the serpent back while the people beat their gongs to drive it off.

![Brand sheet](assets/brand/brand_sheet.png)

The myths, gods and creatures come from documented Philippine folklore (Visayan, Bicolano and
Tagalog). The story bible in [`docs/STORY.md`](docs/STORY.md) lists every element and whether
it is folklore, history or invented for the game.

## Ways to play

| Mode | What it is |
|---|---|
| **Kampanya** (campaign) | Five chapters of five islands: 1-1 to 1-5, 2-1 to 2-5 and so on. Islands 1-4 of each chapter are waves, waves, *survive until dawn* and a *champion*; every fifth island holds a great spirit. Earn up to three stars per island. |
| **Paglalakbay** (the voyage) | The roguelike run: Tondo to Albay, a blessing of the gods at every island, the Bakunawa at the end. |
| **Bantay** (the watch) | Endless waves on one island, a great spirit every fifth wave. Opens after 1-5. |
| **Halimaw** (boss rush) | All five great spirits in a row, a blessing between each. Opens after 5-5. |

Every mode can be played alone or in **co-op** (up to four players).

### The campaign

| Chapter | Island | Great spirit (x-5) | Reward |
|---|---|---|---|
| 1. Ang Punso | Punso Fields, Tagalog lowlands | **Aswang**, villager by day and hound by night | Itak (bolo) |
| 2. Ang Siquijor | Siquijor, island of healers | **Mambabarang**, the insect sorcerer | Hero: Banog |
| 3. Ang Banahaw | Mount Banahaw | **Bungisngis**, the one-eyed laughing giant | Kris |
| 4. Ang Ibalong | Ibalong, old Bicol | **Oryol**, the serpent of the Ibalong epic | Hero: Alon |
| 5. Ang Albay | The shore beneath Mayon | **Bakunawa**, the moon-eating serpent | Opens Halimaw |

Each great spirit has two phases (the Bakunawa three) and shows every attack on the ground before it
lands. The fights and their folklore are described in [`docs/STORY.md`](docs/STORY.md#the-great-spirits).

### Heroes

| Hero | From | Starting weapon | Skill | Ultimate |
|---|---|---|---|---|
| **Kidlat** | Mactan, maharlika warrior | Kampilan | Bagyo: blade whirl | Kulog ng Mactan: lightning on every creature |
| **Liksi** | Butuan, navigator | Pana | Ulan ng Pana: arrow storm | Ulan ng Bituin: star arrows rain |
| **Mayumi** | Panay, babaylan | Agimat rod | Anito Ring: spirit orbs | Anito: a guardian spirit fights beside her |
| **Amihan** | Siquijor, mananambal | Sumpit | Tambal: heal | Hilom: heal and lift the whole crew |
| **Banog** | Lanao, bagani | Sibat | Kalasag: block everything for 3s | Dagit: the hawk's dive |
| **Alon** | Sulu, lantakero | Lantaka | Kanyon: bursting volley | Bagyong Bakal: shells on every creature |

Banog and Alon are earned in the campaign (chapters 2 and 4) or bought at the tindahan.

### Weapons

Any owned weapon fits any hero (choose it on the hero screen).

| Weapon | Style |
|---|---|
| Kampilan | Long blade, cuts enemy shots out of the air |
| Pana | Bow: fast, accurate arrows |
| Agimat rod | Spirit orbs that pass through foes |
| Sumpit | Blowgun: poison darts |
| Sibat | Spear: a long, narrow thrust that pierces |
| Lantaka | Bronze swivel cannon: slow shells that burst |
| Kris | Wavy blade: very fast cuts that make foes bleed |
| Itak | Farm bolo: wide, quick sweeps |
| Tirador | Slingshot: three pebbles at once |

### The tindahan and rewards

Every creature drops **barya** (coins). Clearing islands, first clears, bosses and new records pay
more. Spend them at the **tindahan** on heroes, weapons and three permanent upgrades (Buhay: health,
Lakas: damage, Liwanag: faster skill and ultimate), three ranks each. Progress is saved on the phone.

### In a fight

- **Islands, not rooms:** you walk on land; shots fly over water.
- **Dodge roll** for everyone. The **skill** charges with light (from hits and fireflies); the
  **ultimate** charges slowly from kills and damage.
- **Health beads and amulets:** amulets (anting-anting) absorb hits and recharge.
- **Blessings of the gods** at each dambana in the voyage and the boss rush.
- **Sound:** agung, kulintang and dabakan music and effects, all synthesized.

The **Alamat** (lore book) has every hero, creature, god and place, with its folklore source.
**Prologo** replays the opening story.

## Controls

| Touch | Action |
|---|---|
| Left half | Floating joystick |
| Crossed blades (big diamond) | Hold to attack (auto-aims) |
| Wind (small diamond) | Dodge roll |
| Sun | Skill, when your light is full |
| Kris and moon | Ultimate, when its meter is full |
| Cards at a dambana | Choose a blessing |

Web build: `WASD` move, `Space` attack, `Shift` dodge, `K` skill, `U` ultimate, `1-3` choose a
blessing, `Esc` pause.

## Co-op

- **Sa bahay (offline):** up to four phones on the same Wi-Fi or hotspot, no internet. The join
  screen finds nearby crews by itself. Needs the installed app (EAS build), not Expo Go.
- **Online:** up to four players anywhere, joined by a four-letter room code, through a small relay
  server ([`server/relay.mjs`](server/relay.mjs)) that you host. Works in Expo Go and on the web too.

Setup, hosting the relay, and how it works: [`docs/COOP.md`](docs/COOP.md).

## Running it

```bash
npm install
npx expo start              # scan the QR code with Expo Go on Android
npx eas-cli@latest build -p android --profile preview   # installable APK
```

Single-file web build:

```bash
npx expo export --platform web --output-dir dist
python3 tools/build_web_single.py dist maharlika.html
```

## Assets

Everything is drawn in [`tools/generate_assets.py`](tools/generate_assets.py) as pixel maps or
small procedural routines (Baybayin is rendered from Noto Sans Tagalog). Run
`python3 tools/generate_assets.py` (needs Pillow and `npm install`) to regenerate:

- six heroes, seven creatures, five great spirits (Aswang, Mambabarang, Bungisngis, Oryol and the
  Bakunawa with its coils), Haliya, nine weapons, shots, slash, lightning and explosion effects
- island maps for the voyage and all 25 campaign islands (sea, surf, sand, themed ground and props
  such as punso, banana, balete, rocks, bronze lamp posts) with collision grids in `src/game/rooms.json`
- balangay, dambana, agung; HUD medallion, bead pips, eight deity emblems, touch controls
- title (Mayon, the eclipse, the Bakunawa and the fleet), select, defeat, dawn screens; logo
  and Baybayin logo; 8 story panels; 6 dialogue portraits; brand sheet; app icons

Sound is generated the same way by [`tools/generate_sounds.py`](tools/generate_sounds.py)
(standard library only): `python3 tools/generate_sounds.py` writes `assets/sounds/*.wav` and
`src/sounds.ts`.

## Project layout

```
App.tsx                    screen flow: title → mode → campaign map / hero select → solo or co-op → game → result
src/game/data.ts           heroes, weapons, creatures, the gods' blessings
src/game/story.ts          all story text, bios with sources, island names in Baybayin
src/game/engine.ts         simulation: islands, melee and ranged combat, dodge, light, blessings, AI
src/game/campaign.ts       chapters, levels, modes, rewards
src/game/bosses.ts         the land bosses (Aswang, Mambabarang, Bungisngis, Oryol)
src/save.ts                coins, unlocks, loadouts, stars (AsyncStorage)
src/net/                   co-op: Wi-Fi sockets, online relay transport, snapshots
src/screens/               Title, Campaign, Select, Shop, Coop, Game, Result, Story, Codex
server/relay.mjs           online co-op relay (Node, WebSocket)
src/ui.tsx                 palette, pixel and Baybayin text, buttons, panels
src/audio.ts               sound effects and music (expo-audio)
tools/generate_assets.py   all art
tools/generate_sounds.py   all sound
docs/STORY.md              story bible and sources
```
