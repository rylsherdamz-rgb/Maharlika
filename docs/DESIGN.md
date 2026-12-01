# Maharlika UI design

The menus serve one job: get a player into a fight fast, and make progress and choices obvious.
Landscape phones first (design at 800×360 dp, safe margins 16 dp).

## Principles

1. **One primary action per screen.** It is the only gold-filled button, always bottom-right
   (where the right thumb rests). Everything else is secondary.
2. **Same frame everywhere.** Top bar: back (top-left), screen title, coins (top-right). Content in
   the middle. Bottom bar: secondary actions left, the primary action right.
3. **Show, don't explain.** Art and short labels; at most one line of helper text per screen.
   No paragraphs on menus (lore lives in the Alamat).
4. **Restraint.** Solid panels, no see-through overlays, no glows, no gradients on controls, no
   boxed icons. Gold only marks the main action and the current selection. Red only marks bosses
   and danger.
5. **No scrollbars.** Lists that overflow scroll without indicators.
6. **Big touch targets.** Buttons at least 44 dp tall; cards at least 64 dp.

## Palette (70 / 20 / 10)

| Role | Color | Use |
|---|---|---|
| Night (70%) | `#0e0c1c` background, `#1a1630` surface, `#241e3e` raised, `#3a3050` line | screens, panels, borders |
| Text | `#fff6e4` primary, `#b2a8c4` secondary | |
| Gold (10%) | `#ffcf5a` | the primary button, the selected item, stars |
| Teal (support) | `#4fb8b0` | co-op and online |
| Red (support) | `#d63a30` | bosses, locks, damage |

## Type (Pixelify Sans)

Display 28 (logo-level numbers), Title 16, Heading 12, Body 9, Caption 7. Captions never wrap past
two lines. Baybayin only as a decorative second line under a Tagalog name.

## Components

- **PrimaryButton:** solid gold fill, dark text, 44 dp tall, pixel bevel (light top, dark bottom).
- **SecondaryButton:** raised surface, 2 dp line border, light text.
- **IconLink:** pixel icon above a caption, no box (title screen secondary actions).
- **Card:** surface fill, 2 dp line border. Selected: gold border. Locked: content at 40%, a padlock,
  and a one-line unlock condition.
- **Tabs:** a segmented row; the active tab is filled gold.
- **TopBar / BottomBar:** the frame above.

## Screens

```
Loading            [ logo ]  moon  ▬▬▬▬▬▬▬▭▭  "Inihahanda ang bangka…"

Title              ┌──────────── art: Mayon, eclipse, the fleet ─────────────┐
                   │ MAHARLIKA                                  ◎ 1,240   ⚙  │
                   │ ᜋᜑᜇ᜔ᜎᜒᜃ                                                    │
                   │ Ang Gabi ng Bakunawa                                     │
                   │                                                          │
                   │  ⚑ Samahan   ▤ Tindahan   ❖ Alamat        [  MAGLARO  ] │
                   └──────────────────────────────────────────────────────────┘
                   One primary action (MAGLARO = play). Three icon links.

Play (modes)       ← MAGLARO                                          ◎ 1,240
                   ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
                   │ emblem │ │ emblem │ │ emblem │ │ emblem │
                   │KAMPANYA│ │PAGLALAK│ │ BANTAY │ │HALIMAW │
                   │Campaign│ │ Voyage │ │Endless │ │Boss rush│
                   │12/75 ★ │ │ won 2× │ │best 14 │ │🔒 5-5   │
                   └────────┘ └────────┘ └────────┘ └────────┘
                   Tap a card = go. No extra confirm.

Campaign           ← KAMPANYA                                         ◎ 1,240
                   chapters 1 2 3 4 5 (boss faces)   art: the chapter's panel
                   ○1-1 ─ ○1-2 ─ ○1-3 ─ ○1-4 ─ ◉1-5
                   1-3 Until Dawn · Survive 40s · ★★☆      [ CHOOSE CREW ]

Hero select        ← CHOOSE YOUR CREW                                 ◎ 1,240
                   hero grid (2 rows)        │ name, role, 3 stats
                                             │ skill · ultimate (1 line each)
                   weapon ▸ [Kampilan]  charm ▸ [Asin]
                   [ CO-OP ]                                [ SET SAIL ]

Shop               ← TINDAHAN   Heroes | Weapons | Charms | Upgrades   ◎ 1,240
                   item grid                 │ selected item: art, text
                                             │                [ BUY 600 ]
                   Select first, then buy: no accidental purchases.

Co-op              ← SAMAHAN        Sa bahay (Wi-Fi) | Online
                   art: Tondo pier at night
                   [ JOIN ]                                 [ HOST ]

Result, Settings, How to play, Credits follow the same frame.
```

## Art the screens need

| Asset | Size | Where |
|---|---|---|
| Mode emblems: campaign (sea chart), voyage (balangay sail), endless (watch lantern), boss rush (serpent eye) | 32×32 | Play |
| Icons: back, settings, help, book, stall, crew, wifi, globe, play, check | 12×12 | everywhere |
| Backgrounds: sea chart of the islands, tindahan stall at night, Tondo pier at night | 320×180 | Campaign, Shop, Co-op |
| Loading art | reuses the title painting | Loading |
