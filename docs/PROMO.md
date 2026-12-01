# Promo video: plan and storyboard

Everything needed to make the launch trailer and the short teasers. The art comes straight from
the game (`python3 tools/promo_kit.py` exports it to `dist/promo-kit/`); gameplay footage is
captured from the web build. This document is the brief: a video tool (HyperFrames, Remotion,
Premiere, CapCut) builds from it.

## The pitch

**Logline.** In a Philippines that was never conquered, the moon is being swallowed, and the
monsters of every island's old stories have come out to make sure no one stops it.

**What makes it different, in the order a viewer should feel it:**
1. *The premise*: Lapulapu's victory at Mactan was the end of it. Five hundred years on, the islands
   are Maharlika, free, and Baybayin is on every sign.
2. *The myths are real and accurate*: the Bakunawa and the seven moons, Haliya the masked moon
   goddess, the aswang, tikbalang, kapre, wakwak, and heroes out of the epics (Lam-ang, Aliguyon,
   Sulayman, Tuwaang, Urduja).
3. *The game*: a fast pixel-art action roguelike; 14 heroes, 30 weapons including black-powder
   guns, forged loot with bisa (powers), seven great spirits, co-op on one Wi-Fi.
4. *The hook*: a villain under it all, Sitan of Kasamaan, and his four servants, glimpsed at the
   end of every chapter.

**Tone.** Mythic and warm, never grimdark. Night-blue and lantern-amber, the palette of the game.
Gongs, not orchestras.

## Deliverables

| Cut | Ratio | Length | Where |
| --- | --- | --- | --- |
| Launch trailer | 16:9, 1920x1080 | 60 s | Store page, YouTube |
| Teaser | 9:16, 1080x1920 | 30 s | TikTok, Reels, Shorts |
| Bumper | 16:9 and 9:16 | 15 s | Ads, stories |
| Store screenshots | 16:9 | stills | From the plates and gameplay captures |

## Launch trailer (60 s)

Music: one track that starts as a lone agung, adds kulintang at 0:14, drums at 0:30, and drops to
silence at 0:50 for the villain. Every cut lands on a beat. Text is set in the game's pixel font,
English with the Filipino under it, small.

| Time | Picture | Kit file / capture | On screen | Sound |
| --- | --- | --- | --- | --- |
| 0:00-0:04 | Shallows of Mactan; slow push in | `frames/story_01_mactan.png` | "Mactan, 1521." | Surf, one gong |
| 0:04-0:08 | The free islands, Baybayin signs, balangay | `frames/story_02_maharlika.png` | "No one ever conquered us." | Gong, crowd murmur |
| 0:08-0:12 | Seven moons, the serpent rising | `frames/story_03_legend.png` then `story_05_eclipse.png` | "Until the moon began to bleed." | Low drone, serpent roar (sfx_roar) |
| 0:12-0:14 | Haliya on the shore, mask catching light | `frames/story_04_haliya.png` | | Kulintang enters |
| 0:14-0:20 | The cast walks on, one at a time, in their idle loops | `sprites/heroes/*_idle_*.png` flipbook over `frames/lineup_heroes.png` | Names drop in, one per beat | Kulintang |
| 0:20-0:24 | Title drop of an island, then the first wave crashing in | Capture: voyage start, Tondo | (the game's own title drop) | |
| 0:24-0:30 | Combat montage, two seconds a shot: kampilan whirl, a wakwak swoop, an amomongo slam | Capture | | Hits on the beat |
| 0:30-0:36 | Guns: pistola flash, luthang through a line of foes, the kulebrina's held beat | Capture, plus `frames/lineup_guns_gold.png` for 1 s | "Black powder. Bronze. Iron from the sky." | Drums enter; sfx_gun, sfx_burst |
| 0:36-0:40 | Loot: a gold beam on the ground, the label "GINTONG KRIS NG KIDLAT", lightning leaping | Capture | "Forged loot. Every blade has its bisa." | Coin chimes |
| 0:40-0:46 | The great spirits, fast cuts: Aswang, Mambabarang, Bungisngis, Oryol, Berberoka | `frames/lineup_great_spirits.png`, captures of each fight | Each name in red | Roar, gong hits |
| 0:46-0:50 | Co-op: two heroes back to back on the shore, the Bakunawa rising behind | Capture: shore, co-op | "Play together." | Full drums |
| 0:50-0:55 | Silence. Sitan's gate, four kneeling shapes, two red eyes open | `frames/story_kasamaan.png` | "The moon was never the prize." | Silence, then a heartbeat |
| 0:55-1:00 | Title and Baybayin logo; store badges | `frames/00_title.png` | "MAHARLIKA: Ang Gabi ng Bakunawa" | One gong, rings out |

## Teaser (30 s, vertical)

Hook in the first second; most viewers decide there.

| Time | Picture | On screen |
| --- | --- | --- |
| 0:00-0:02 | Close on the Bakunawa's eye opening (crop of `sprites/enemies/bakunawa_2.png`) | "What if we were never colonized?" |
| 0:02-0:08 | Gameplay, vertical crop centred on the hero | "And every myth was true?" |
| 0:08-0:16 | Six fast heroes, six fast monsters, alternating | Hero and monster names |
| 0:16-0:24 | Gun, loot beam, boss phase change | "Guns. Loot. Great spirits." |
| 0:24-0:30 | Title over the red moon | "Maharlika. Coming soon." |

## Bumper (15 s)

Red moon (0-3 s), a hero lands a heavy blow with hit-stop (3-8 s), the great spirits lineup (8-11 s),
title (11-15 s).

## Capturing gameplay

1. `npx expo export --platform web --output-dir dist/web` and serve it (`python3 -m http.server`
   from `dist/web`), or record the phone build directly (iOS screen recording, Android `adb
   shell screenrecord`).
2. Set the window to exactly 1920x1080 (or 1080x1920 for the vertical cuts) so nothing is rescaled.
3. Record at 60 fps (OBS, or Playwright's `recordVideo`). Pixel art blurs under compression at low
   bitrates, so export at a high bitrate and never scale by a non-whole factor.
4. Moments worth setting up on purpose:
   - a pack of creatures spawning in their dust rings, then a kampilan whirl clearing them;
   - a wakwak marking its line and swooping (Endless mode reaches them quickly);
   - the culverin's hit-stop on a pack, and Pira's ultimate fan of shot;
   - a great-spirit weapon drop with its rarity beam and label;
   - banga breaking and spilling barya;
   - each great spirit's phase change;
   - two players in co-op on the shore.

## What the video must not do

- No real-world flags, logos or national symbols beyond what the game itself shows.
- No claim that the myths are "Filipino religion" as a whole; they are regional, and the game
  credits each one (Tagalog, Visayan, Bicolano, Ifugao, Maranao, Manobo).
- No footage from a build with debug overlays or test values.

## Next step

Build the trailer from this document with the HyperFrames skill (or any editor): the plates and
sprite flipbooks drop straight in, and the timing table above is the edit decision list.
