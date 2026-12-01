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
| **Kampanya** (campaign) | Seven chapters of five levels: 1-1 to 1-5, 2-1 to 2-5 and so on. Levels 1-4 of each chapter are waves, waves, *survive until dawn* and a *champion*; every fifth holds a great spirit. Each level is a short sail: one or two islands on the way (a blessing at each dambana, sometimes a cave to explore), then the level's own island, then the balangay home. Earn up to three stars per level. |
| **Paglalakbay** (the voyage) | The roguelike run: Tondo to Albay, a blessing of the gods at every island, the Bakunawa at the end. Each leg picks one of its islands: Punso Fields or the **Chocolate Hills of Bohol**, Siquijor or the Sulu Sea, Banahaw, the Ifugao Terraces or **Taal Volcano**, Ibalong or **Palawan**. |
| **Bantay** (the watch) | Endless waves on one island, a great spirit every fifth wave. Opens after 1-5. |
| **Halimaw** (boss rush) | All seven great spirits in a row, a blessing between each, the **Berberoka** among them: the water ogre of Apayao, who swallows heroes whole (cut your way out from inside). Opens after 5-5. |

Every mode can be played alone or in **co-op** (up to four players).

### The night fights back

- **Lamon ng Buwan (the moon is eaten).** While creatures stand on an island, the Bakunawa eats the
  moon. Every 30 seconds the creatures grow wilder (*galit*: +20% speed and attack rate, up to three
  times). Clearing the island gives the moon back; on the watch, every wave does. Kiting forever loses.
- **Deeper islands are meaner.** Creatures move and shoot a little faster on every island further
  from Tondo and in every cave chamber. Amulets wait 4 seconds after a hit and refill one every 1.5s.
- **Mahirap** adds +1 damage to every blow and slows amulet recharge.
- **Panata (vows).** Once a voyage is won, swear vows to Haliya before a voyage, the watch or the
  boss rush: *Dugo* (+1 damage taken), *Gutom* (no herbs), *Hangin* (creatures 25% faster),
  *Walang Bakod* (amulets only recharge on a cleared island), *Kampeon* (a champion every wave) and
  *Gutom ng Bakunawa* (the moon is eaten twice as fast). Each vow pays +25% barya, a won voyage or
  boss rush pays 5 ginto per vow, and the most vows kept on a won voyage is your record.

### A story told while you sail

- **Haliya remembers you.** Her greeting at the docks changes with your voyages: your first run,
  where you last fell, your first win, a hero she has not met, co-op, your first cave or mutya.
  Each one-time remark is spoken once.
- **Every voyage island has a local** who meets you as you land (Mang Tonyo of the punso fields,
  Aling Pilar of Bohol, Lola Sela of Siquijor, Datu Amil of Sulu, Ka Berto on Banahaw, Apo
  Dulnuan of the terraces, Mang Celso of Taal, Tala of Palawan, Lakay Esteban of Ibalong). Your
  hero answers in their own voice, and the local comes out to thank you once the island is safe.
- **Great creatures arrive with a title card** between letterbox bars.
- **Aling Nena's stall:** on every other cleared voyage island she lays out three wares (always
  herbs, plus a whetstone, an anting-anting, a jar of fireflies or a weapon). Walk onto one to buy
  it with the run's barya; every coin spent is one you do not bank. Prices rise island by island.
- **Mutya:** great creatures drop a charm that blesses the whole crew for the rest of the run:
  *Pangil ng Bungisngis* (+25% damage), *Gintong Buhok ng Tikbalang* (cave guardian; faster, quicker
  dodge), *Mutya ng Kapre* (cave guardian; +2 health, heal on each island) and *Kaliskis ng
  Bakunawa* (+3 amulets that recharge twice as fast). A second copy turns into barya.
- **Critical hits:** one blow in ten lands true for double damage, a big number and a brief freeze.

### The campaign

| Chapter | Island | Great spirit (x-5) | Reward |
|---|---|---|---|
| 1. Ang Punso | Punso Fields, Tagalog lowlands | **Aswang**, villager by day and hound by night | Itak (bolo) |
| 2. Ang Siquijor | Siquijor, island of healers | **Mambabarang**, the insect sorcerer | Hero: Banog |
| 3. Ang Banahaw | Mount Banahaw | **Bungisngis**, the one-eyed laughing giant | Kris |
| 4. Ang Ibalong | Ibalong, old Bicol | **Oryol**, the serpent of the Ibalong epic | Hero: Alon |
| 5. Ang Albay | The shore beneath Mayon | **Bakunawa**, the moon-eating serpent | Opens Halimaw |
| 6. Ang Apayao | The river country of the north | **Berberoka**, the water ogre who drinks rivers dry | Hero: Aliguyon |
| 7. Ang Kasamaan | The underworld beneath the gate | **Hukluban**, whose raised hand kills, or mends | Kulebrina |

Every chapter ends on an omen, a glimpse in the dark of who is really behind the night: Sitan, keeper
of Kasamaan, and his four servants, one behind each great spirit. Chapters 6 and 7 follow them down
through the gate.

Each great spirit has two phases (the Bakunawa three) and shows every attack on the ground before it
lands. The fights and their folklore are described in [`docs/STORY.md`](docs/STORY.md#the-great-spirits).

### Heroes

| Hero | From | Starting weapon | Skill | Ultimate |
|---|---|---|---|---|
| **Kidlat** | Mactan, maharlika warrior | Kampilan | Bagyo: blade whirl | Kulog ng Mactan: lightning on every creature |
| **Liksi** | Butuan, navigator | Pana | Ulan ng Pana: arrow storm | Ulan ng Bituin: star arrows rain |
| **Mayumi** | Panay, babaylan | Agimat rod | Anito Ring: spirit orbs | Anito: a guardian spirit fights beside her |
| **Amihan** | Siquijor, mananambal | Sumpit | Tambal: heal | Hilom: heal and lift the whole crew |
| **Banog** | Lanao, bagani | Sibat | Kalasag: block and turn back every shot for 3s | Dagit: the hawk's dive |
| **Alon** | Sulu, lantakero | Lantaka | Kanyon: bursting volley | Bagyong Bakal: shells on every creature |
| **Dalisay** | Maguindanao, kulintangan | Agung | Tagunggo: a stunning gong blast | Ang Ingay: the great noise |
| **Hiraya** | Ma-i, trader | Bagakay | Lambat: a holding net | Habagat: the monsoon throws everything back |
| **Lam-ang** | Ilocano epic hero | Talibong | Asong Puti: his white dog hunts for 6s | Muling Buhay: heal, and a killing blow raises him |
| **Urduja** | Warrior princess of Tawalisi | Barong | Sigaw ng Hukbo: the crew hits harder and faster | Unos ng Talim: a storm of blades |
| **Aliguyon** | Ifugao, hero of the *Hudhud* | Bangkaw | Paikot: spins like a top, spear out | Pumbakhayon: his rival-turned-brother fights beside him |
| **Sulayman** | Mantapuli, brother of Indarapatra | Panabas | Lipad: flies to where he aims and lands with a blow | Apat na Halimaw: cuts down the four strongest |
| **Tuwaang** | Kuaman, Manobo epic hero | Gunong | Sakay sa Kidlat: rides the lightning, striking both ends | Pagbaba: untouchable among the dead for 5s |
| **Pira** | Tondo, heir of Panday Pira | Luthang | Lantakang Bantay: a swivel gun that fires on its own | Paputok: every gun in the forge at once |

Banog, Alon and Dalisay are earned in the campaign (chapters 2, 4 and 5) or bought for barya;
Hiraya, Sulayman, Tuwaang and Pira are bought for barya, and Aliguyon joins after chapter 6. The two legends, **Lam-ang** and **Urduja**, cost **ginto** (below).
Every hero has a full set of animated poses: idle, walk, attack, dodge roll and hurt.

### Weapons

Thirty weapons, guns among them. Any owned weapon fits any hero (choose it on the hero screen), and chests on the
voyage drop weapons you can try for the rest of a run.

**Forged weapons (150 more).** Weapons found as loot may come forged in one of five metals: every
weapon in every forge, each with its own name and art (*Tansong Kampilan*, *Pilak na Kris*, *Gintong
Sibat*, *Bulalakaw na Pana*, *Pinagpalang Itak*). Chests, champions and every great spirit drop them;
luckier sources and deeper islands turn up rarer metals. Swapping leaves the old weapon on the ground.

| Forge | Rarity | Effect |
|---|---|---|
| Tanso (bronze) | karaniwan | +15% damage |
| Pilak (silver) | di-karaniwan | +20% damage, quicker; half again against the aswang, manananggal and tiyanak |
| Ginto (gold) | bihira | +30% damage; creatures it fells drop more barya |
| Bulalakaw (star-iron) | napakabihira | +45% damage, more true blows |
| Diwata (blessed) | alamat | +60% damage, quicker; powers charge half again faster |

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
| Agung | Bossed gong: rings out all around and turns shots aside |
| Bagakay | Bamboo darts, two at a time, through foes |
| Panabas | Great chopping blade: slow, heavy, wide |
| Balaraw | Daggers thrown in quick pairs |
| Bangkaw | Throwing spear: heavy, runs through foes |
| Lingganay | Bronze bell: three chimes in a fan |
| Baston | Arnis sticks: quick strikes that knock foes back |
| Buntot Pagi | Stingray-tail whip: long, narrow, poisons |
| Barang | Spirit beetles that seek foes and poison them |
| Barong | Tausug leaf-blade: one cut in four lands double |
| Talibong | Long Visayan blade: wide reach, cuts bleed |
| Lambat | Weighted net: holds what it lands on |
| Sundang | Visayan bolo: wide, quick chops |
| Gunong | Moro thrusting dagger: very fast, one stab in three finds the gap |
| Tungkod | Kamagong staff: wide sweeps that throw foes back |
| Pana ng Apoy | Fire arrows that burst and leave a burn |
| Pistola | Flintlock pistol: quick, straight shots |
| Luthang | Matchlock musket: slow, the ball goes through a line of foes |
| Escopeta | Blunderbuss: a wide blast of shot |
| Sumpak | Village pipe gun: three slugs, quick to reload |
| Kulebrina | Bronze culverin: a ball that lands like an earthquake |

Guns flash at the muzzle; the long guns smoke and kick the shooter back.

**Bisa.** Some found weapons carry a power, more often the rarer the metal, and it is in the name
(*Gintong Kris ng Kidlat*): **kidlat** (a blow in five leaps as lightning), **apoy** (burns),
**dugo** (every sixth kill mends 1), **hangin** (15% faster), **swerte** (+1 barya a kill). A weapon
on the ground says what it is and how its damage compares with yours. **Banga** (clay jars) stand
on every island you fight on: break them for barya, light, herbs, now and then a weapon, and once in
a while a startled duwende.

### The tindahan and rewards

Every creature drops **barya** (coins). Clearing islands, first clears, bosses and new records pay
more. The **tindahan** (shop) has five shelves:

- **Heroes**, **Weapons**, **Charms** (anting-anting, one worn at a time) and **Upgrades** (Buhay:
  health, Lakas: damage, Liwanag: faster skill and ultimate; three ranks each), all for barya,
  except the two legends.
- **Ginto**, the premium shelf. Ginto is the second coin. It buys the legends (400 each) and trades
  for barya pouches. It comes from real-money packs (**Dakot**, **Supot** and **Baul ng Ginto**) and
  the one-time **Pakete ng Alamat** (both legends and 300 ginto). It is also earned in play: 25 for
  each chapter's great spirit (first clear), 20 for a voyage won on Mahirap, 15 for a boss rush won.

Purchases use the platform store (Google Play Billing / StoreKit) through
[`expo-iap`](https://github.com/hyochan/expo-iap). They need a development or store build (not Expo
Go), and the products must exist in Play Console / App Store Connect with these ids: `ginto_100`,
`ginto_550`, `ginto_1200` (consumable) and `pakete_alamat` (non-consumable). Until then the shelf
shows **Unavailable** and nothing is granted. Each store transaction is granted once, and *Restore
purchases* brings back the legends pack. Grants happen on the device, with no server-side receipt
check yet. Progress is saved on the phone.

### In a fight

- **Islands, not rooms:** you walk on land; shots fly over water. Voyages sometimes swap Siquijor for
  the **Sulu Sea** and Banahaw for the **Ifugao terraces**.
- **Dodge roll** for everyone. The **skill** charges with light (from hits and fireflies); the
  **ultimate** charges slowly from kills and damage.
- **Health beads and amulets:** amulets (anting-anting) absorb hits and recharge.
- **Antas (level):** the crew shares experience from every creature; each level adds health, damage
  and a little speed, up to 15.
- **Kaban (chests)** on every cleared voyage island: barya, fireflies, herbs, and a weapon to swap
  for or a **hasaan** (whetstone, +20% damage a level, up to +5).
- **Yungib (caves):** one or two voyage islands open a cave of three dark chambers, lit only around
  the crew, with a giant guardian and a great kaban at the bottom.
- **Hirap (difficulty)** for the voyage and the watch: Madali, Katamtaman, and Mahirap (opens once a
  voyage is won). Harder runs pay more barya.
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

Tests (headless, no device), run by CI on every push:

```bash
npm run test:engine        # engine rules: weapons, caves, vows, powers, pathing (tests/engine)
npm run test:integration   # tests/integration, below
npm test                   # both
```

The integration tests play the real game code end to end:

- `playthrough.test.js`: a bot plays every campaign level with every hero, voyages through their caves
  on every difficulty, the boss rush with every weapon, the watch, and four-player crews, and feeds
  the results through the save file the way `App.tsx` does (levels open in order, chapter rewards,
  Mahirap). A level the bot cannot finish in three tries fails the test: that is how softlocks show.
- `save.test.js`: the save against an in-memory AsyncStorage: restarts, damaged and foreign saves, the
  tindahan, store receipts paying once, Mahirap and the vows.
- `coop.test.js`: the real relay (`server/relay.mjs`) on a free port, with `HostLink` and `ClientLink`
  playing through it: lobby, steering, snapshots, leaving, refusals, a relay that goes away, a phone
  that drops silently, and frame sizes.

The tindahan's store needs a development
build (`npx expo run:android`, or `npx eas-cli@latest build --profile development`).

## Assets

Everything is drawn in [`tools/generate_assets.py`](tools/generate_assets.py) as pixel maps or
small procedural routines (Baybayin is rendered from Noto Sans Tagalog). Run
`python3 tools/generate_assets.py` (needs Pillow and `npm install`) to regenerate:

- fourteen heroes, eleven creatures (each with a four-frame cycle), seven great spirits (Aswang, Mambabarang, Bungisngis, Oryol, Berberoka, Hukluban
  and the Bakunawa with its coils), Haliya, nine weapons, shots, slash, lightning and explosion effects
- island maps for the voyage and all 35 campaign islands (sea, surf, sand, themed ground and props
  such as punso, banana, balete, rocks, bronze lamp posts) with collision grids in `src/game/rooms.json`
- balangay, dambana, agung; HUD medallion, bead pips, eight deity emblems, touch controls
- title (Mayon, the eclipse, the Bakunawa and the fleet), select, defeat, dawn screens; logo
  and Baybayin logo; 8 story panels; 6 dialogue portraits; brand sheet; app icons

Sound is generated the same way by [`tools/generate_sounds.py`](tools/generate_sounds.py)
(standard library only): `python3 tools/generate_sounds.py` writes `assets/sounds/*.wav` and
`src/sounds.ts`. The menu, cave and boss music, plus the click, chest, mutya and level-up effects,
come from [`tools/generate_audio.py`](tools/generate_audio.py) (numpy + ffmpeg), synthesized from
approximations of the kulintang, agung, dabakan, kubing and suling into `assets/audio/*.mp3`. The
game switches music by itself: menus, islands, caves, great spirits and the Bakunawa each have
their own. On the web, audio starts after the first tap or key press.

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
