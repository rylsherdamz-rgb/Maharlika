#!/usr/bin/env python3
"""MAHARLIKA asset generator.

Maharlika is a roguelike set in an archipelago that was never colonized. Every piece of
art is defined here as a hand-drawn pixel map (or a small procedural routine)
and rendered to PNG with nearest-neighbour upscaling so it stays crisp on
high-density Android screens.

    python3 tools/generate_assets.py

Outputs:
    assets/sprites/**    guardians, folklore creatures, weapons, shots, items, tiles
    assets/ui/**         HUD icons and touch controls
    assets/screens/**    title / select / defeat / dawn backgrounds, logo, titles
    assets/rooms/**      pre-rendered purok (village zone) maps
    assets/brand/**      brand sheet: logo, palette, cast lineup
    assets/story/**      illustrated story panels (intro + ending)
    assets/portraits/**  32x32 dialogue portraits
    assets/icon.png ...  app icon, adaptive icon layers, splash
    src/game/rooms.json  collision grids matching the rendered rooms
    src/assets.ts        typed require() registry for every PNG
    assets/preview.png   contact sheet of everything
"""
import json
import math
import os
import random

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

SPRITE_SCALE = 8   # 16px art -> 128px png
SCREEN_SCALE = 4   # 320x180 art -> 1280x720 png
ROOM_SCALE = 4

# ---------------------------------------------------------------- palette
# Moonlit teal night + warm lantern amber + bamboo and leaf greens.
PAL = {
    "K": (12, 22, 28),       # outline (teal-black)
    "k": (28, 48, 58),       # deep shade
    "W": (255, 252, 236),
    "w": (222, 214, 190),    # cloth off-white
    "D": (36, 28, 30),       # black hair
    "R": (214, 58, 48),      # red
    "r": (126, 30, 34),      # dark red
    "O": (240, 132, 40),     # flame orange
    "A": (255, 186, 72),     # lantern amber
    "Y": (255, 232, 130),    # glow yellow
    "y": (176, 122, 42),     # brass / ochre
    "G": (98, 178, 74),      # leaf
    "g": (42, 106, 58),      # dark leaf
    "Q": (204, 196, 102),    # bamboo
    "q": (134, 128, 54),     # bamboo shade
    "T": (54, 164, 160),     # teal
    "t": (24, 92, 104),      # dark teal
    "C": (130, 238, 214),    # spirit green-cyan
    "V": (214, 255, 238),    # spirit glow
    "N": (152, 94, 52),      # wood
    "n": (92, 56, 32),       # dark wood
    "F": (212, 148, 100),    # skin
    "f": (166, 104, 70),     # skin shade
    "E": (20, 14, 18),       # eyes
    "M": (236, 112, 150),    # flower pink
    "S": (156, 162, 156),    # stone
    "s": (100, 106, 104),    # stone shade
    "X": (255, 76, 56),      # red glow
    "B": (66, 112, 196),
    "b": (34, 56, 116),
    "H": (232, 228, 206),    # bone / moon
    "h": (170, 164, 140),
}


def rows_to_img(rows, w=16, h=16, outline=True, pal=PAL):
    """Turn a list of strings into an RGBA image. Short rows are padded."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(rows[:h]):
        if len(row) > w:
            raise ValueError(f"row too long ({len(row)}>{w}): {row!r}")
        for x, ch in enumerate(row):
            if ch in pal:
                px[x, y] = pal[ch] + (255,)
    if outline:
        add_outline(img)
    return img


def add_outline(img, color=PAL["K"]):
    w, h = img.size
    src = img.copy().load()
    px = img.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] != 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] != 0:
                    px[x, y] = color + (255,)
                    break
    return img


def up(img, s):
    return img.resize((img.width * s, img.height * s), Image.NEAREST)


MANIFEST = []


def save(img, rel, scale=SPRITE_SCALE):
    path = os.path.join(ASSETS, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out = up(img, scale) if scale > 1 else img
    out.save(path, optimize=True)
    MANIFEST.append((rel, img))
    return img


def shift_up(rows, n):
    rows = list(rows) + [""] * 16
    return rows[n:16 + n]


# ---------------------------------------------------------------- guardians
# body rows 0..13 plus two leg rows for a 2-frame walk cycle (facing right).
HEROES = {
    # Kidlat: barrio watchman, red putong headwrap, bamboo-plate vest
    "kidlat": {
        "body": [
            "................",
            ".....DDDDDD.....",
            "....DDDDDDDD....",
            "..RRRRRRRRRRR...",
            ".Rr.DFFFFFFFD...",
            ".r..DFEFFFEFD...",
            "....DFFFFFFFf...",
            ".....FFffFFf....",
            "......FFFF......",
            "....QQWQQWQQ....",
            "...QqQWQQWQqQ...",
            "..FQqQQWWQQqQF..",
            "...qQQQWWQQQq...",
            "....kkkkkkkk....",
        ],
        "legs": ["....kk....kk....", ".....kk..kk....."],
    },
    # Liksi: scout in a salakot hat and banana-leaf cloak
    "liksi": {
        "body": [
            "................",
            ".......y........",
            "......yQy.......",
            "....yyQQQyy.....",
            ".yyyQQQQQQQyyy..",
            "..qqqqqqqqqqq...",
            "....FFFFFFF.....",
            "....FEFFFEF.....",
            "....FFFFFFf.....",
            "...gGGGGGGGg....",
            "..gGGgGGGgGGg...",
            "..FgGGGNGGGgF...",
            "...gGGGGGGGg....",
            "....nnnnnnn.....",
        ],
        "legs": ["....nn...nn.....", ".....nn.nn......"],
    },
    # Mayumi: babaylan (spirit healer-priestess), sampaguita in her hair, beads
    "mayumi": {
        "body": [
            "................",
            ".....DDDDDD.....",
            "....DDDDDDDDM...",
            "...DDDDDDDDMMM..",
            "...DDFFFFFFDM...",
            "...DFEFFFEFFD...",
            "...DFFFFFFFFD...",
            "...DDFFMFFFDD...",
            "...DDARARARADD..",
            "...DTTTTTTTTD...",
            "..DTTtTTTTtTTD..",
            "..FTTtTAATtTTF..",
            "...TTtTTTTtTT...",
            "...tttttttttt...",
        ],
        "legs": ["....FF....FF....", ".....FF..FF....."],
    },
    # Amihan: herbalist (manghihilot) in a striped tapis
    "amihan": {
        "body": [
            "................",
            "......DDDD......",
            ".....DDDDDD.....",
            "....DDDDDDDD....",
            "...DDFFFFFFDD...",
            "...DFEFFFFEFD...",
            "...DFFFFFFFFD...",
            "....FFFMMFFF....",
            ".....FFFFFF.....",
            "...wwWWWWWWww...",
            "..wwWWWWWWWWww..",
            "..FRRORRORRORF..",
            "...RROrRROrRR...",
            "...rrrrrrrrrr...",
        ],
        "legs": ["....FF....FF....", ".....FF..FF....."],
    },
}

# ---------------------------------------------------------------- creatures
DUWENDE = [
    "", "",
    ".......R........",
    "......RRr.......",
    ".....RRRRr......",
    "....RRRRRRr.....",
    "...RRRRRRRRr....",
    "....FFFFFFF.....",
    "....FEFFFEF.....",
    "...FFFFFfFFF....",
    "....wwwwwww.....",
    "...gwwwWwwwg....",
    "...ggwwwwwgg....",
    "....ggggggg.....",
    "....nn...nn.....",
]

MANANANGGAL_UP = [
    "",
    ".r............r.",
    ".rr...DDDD...rr.",
    ".rRr.DDDDDD.rRr.",
    ".rRrDDFFFFDDrRr.",
    "..rrDFXFFXFDrr..",
    "...rDFFFFFFDr...",
    "....DDFMMFDD....",
    ".....DwwwwD.....",
    "......wwww......",
    "......RrrR......",
    ".......Rr.......",
    ".......r........",
]
MANANANGGAL_DOWN = [
    "", "",
    "......DDDD......",
    ".....DDDDDD.....",
    "....DDFFFFDD....",
    "..rrDFXFFXFDrr..",
    ".rRrDFFFFFFDrRr.",
    ".rRrrDFMMFDrrRr.",
    ".rRr.DwwwwD.rRr.",
    ".rr...wwww...rr.",
    ".r....RrrR....r.",
    ".......Rr.......",
    "........r.......",
]

TIKBALANG = [
    "",
    ".....DD.........",
    "....DDNNN.......",
    "....DNNNNNN.....",
    "...DDNENNNNNN...",
    "...DNNNNNNNNNw..",
    "...DNNNnnNNNN...",
    "...DDNNN........",
    "....DNNN........",
    "...nNNNNNn......",
    "..nNNNNNNNn.....",
    "..FnNNNNNnF.....",
    "...nNNNNNn......",
    "....nnnnn.......",
    "....kk..kk......",
]

KAPRE = [
    "",
    "....DDDDDDD.....",
    "...DDDDDDDDD....",
    "..DDnnnnnnnDD...",
    "..DnXnnnnXnnD...",
    "..DnnnnnnnDwwwO.",
    "..DDnnnnnnnDD...",
    ".DDDDDDDDDDDDD..",
    ".DDnDDDDDDDnDD..",
    ".DnnDDDDDDDnnD..",
    ".DnnDDgggDDnnD..",
    "..nnDDgggDDnn...",
    "...DDDDDDDDD....",
    "...DDD...DDD....",
    "...nnn...nnn....",
]


def with_legs(rows, legs):
    r = list(rows) + [""] * 16
    r[14] = legs
    return r[:16]


ENEMIES = {
    "duwende": [DUWENDE, shift_up(DUWENDE, 2)],
    "manananggal": [MANANANGGAL_UP, MANANANGGAL_DOWN],
    "tikbalang": [TIKBALANG, with_legs(TIKBALANG, "...kk....kk.....")],
    # kapre fur is dark bark brown so it reads on the night ground
    "kapre": [[r.translate(str.maketrans("Dn", "nN")) for r in rows]
              for rows in (KAPRE, with_legs(KAPRE, "....nnn.nnn....."))],
}


def splash(d, x0, x1, y, f):
    """Foam where the serpent breaks the surface."""
    d.line([(x0, y), (x1, y)], fill=PAL["C"])
    for x in range(x0 + (f % 2), x1, 3):
        d.point((x, y - 1), fill=PAL["V"])
    d.point([(x0 - 1, y - 1 - f % 2), (x1 + 1, y - 2 + f % 2)], fill=PAL["V"])


def bakunawa_head(f):
    """The Bakunawa's head rising from the sea, side-on and facing right. 32x32.

    Frames: 0 and 1 idle (jaw and whiskers sway), 2 the gaping roar it
    shows before a bite or a burst. The neck leans back into the water so
    the silhouette is a long dragon head, never an upright column.
    """
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    T, t, R, Q = PAL["T"], PAL["t"], PAL["R"], PAL["Q"]
    gape = (1, 2, 5)[f]
    sway = (0, 1, 0)[f]
    # crest: a frill of red fins running down the back of the skull and neck
    for (x, y, ln) in ((9, 6, 5), (6, 9, 5), (4, 13, 4), (3, 18, 4), (2, 23, 3)):
        d.polygon([(x, y), (x - ln, y - 2 - sway), (x - 1, y + 3)], fill=R)
    # neck: a thick S-curve leaning back into the water
    d.polygon([(4, 29), (3, 22), (5, 15), (9, 11), (16, 13), (12, 18), (12, 24), (15, 29)], fill=T)
    d.polygon([(11, 17), (14, 13), (16, 14), (13, 19), (13, 24), (15, 29), (12, 29), (11, 23)], fill=Q)  # belly plates
    for y in (19, 22, 25):
        d.line([(11, y), (13, y)], fill=PAL["q"])
    # skull and the long upper snout
    d.polygon([(6, 10), (10, 5), (17, 4), (22, 6), (30, 8), (31, 10), (29, 12), (16, 12), (8, 14)], fill=T)
    d.line([(11, 5), (21, 6)], fill=t)                                    # brow ridge
    d.line([(16, 11), (29, 11)], fill=t)                                  # lip line
    # lower jaw hinged under the eye
    jaw_tip = 12 + gape
    d.polygon([(10, 14), (16, 13), (28, jaw_tip), (27, jaw_tip + 2), (16, 16 + gape // 2), (10, 16)], fill=t)
    if gape > 1:  # mouth and fangs
        d.polygon([(16, 12), (29, 12), (27, jaw_tip), (16, 13 + gape // 2)], fill=PAL["r"])
        for x in (19, 22, 25, 28):
            d.point((x, 12), fill=PAL["W"])
        for x in (20, 23, 26):
            d.point((x, min(jaw_tip, 12 + gape * (x - 16) // 12)), fill=PAL["W"])
    # eye: a glowing moon-gold slit
    d.rectangle([14, 7, 16, 8], fill=PAL["A"] if f < 2 else PAL["X"])
    d.line([(15, 7), (15, 8)], fill=PAL["E"])
    # swept-back horns
    d.line([(10, 5), (4, 1)], fill=PAL["H"])
    d.line([(13, 4), (9, 0)], fill=PAL["h"])
    # whiskers trailing from the snout and the jaw
    d.line([(29, 9), (31, 6 - sway)], fill=PAL["Y"])
    d.line([(17, 15 + gape // 2), (21, 18 + sway), (24, 19 + sway)], fill=PAL["Y"])
    # scales that catch the moonlight
    for (x, y) in ((8, 9), (11, 9), (19, 9), (23, 9), (6, 19), (7, 25)):
        d.point((x, y), fill=PAL["C"])
    add_outline(img)
    splash(d, 1, 17, 30, f)
    return img


def bakunawa_hump(f):
    """One coil of the body arching out of the sea, crested with fins. 16x16."""
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    top = 3 + f % 2
    d.ellipse([0, top, 15, 24], fill=PAL["T"])
    d.ellipse([4, top + 5, 11, 24], fill=PAL["Q"])                        # pale belly on the inside
    d.ellipse([5, top + 6, 10, 24], fill=(0, 0, 0, 0))
    d.rectangle([0, 13, 15, 15], fill=(0, 0, 0, 0))                        # below the waterline
    for x, y in ((4, top + 1), (8, top - 1), (12, top + 1)):             # dorsal fins
        d.polygon([(x - 2, y + 1), (x - 3, y - 3), (x + 1, y + 1)], fill=PAL["R"])
    d.point([(2, top + 6), (13, top + 6)], fill=PAL["C"])
    add_outline(img)
    splash(d, 0, 15, 13, f)
    return img


def bakunawa_tail(f):
    """The tail fin flicking out of the water. 16x16."""
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = f % 2
    d.polygon([(4, 12), (6, 7), (9, 5), (10, 8), (8, 12)], fill=PAL["T"])
    d.polygon([(8, 6), (12, 1 + s), (14, 4), (11, 7)], fill=PAL["R"])       # fan fin
    d.polygon([(8, 6), (5, 1 - s), (7, 1), (10, 5)], fill=PAL["r"])
    d.line([(6, 11), (8, 7)], fill=PAL["Q"])
    add_outline(img)
    splash(d, 2, 12, 13, f)
    return img


def bakunawa_frame(f):
    """Head with two coils and a tail behind it: the brand sheet and preview pose."""
    img = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    img.alpha_composite(bakunawa_tail(f), (0, 16))
    img.alpha_composite(bakunawa_hump(f + 1), (12, 16))
    img.alpha_composite(bakunawa_hump(f), (24, 16))
    img.alpha_composite(bakunawa_head(f), (32, 0))
    return img


# ---------------------------------------------------------------- weapons (point right)
# Each maharlika carries one signature weapon from the islands' own arsenal.
WEAPONS = {
    # kampilan: long single-edged sword with the forked tip, Lapulapu's blade (melee)
    "kampilan": [
        "", "", "", "", "",
        "............S.S.",
        ".nyySSSSSSSSSWS.",
        ".nyywwwwwwwwwS..",
        "..y.............",
    ],
    # pana: bow with a nocked arrow
    "pana": [
        "",
        "........NN......",
        "........wNN.....",
        "........w.NN....",
        "........w..N....",
        "........w..N....",
        "..QQQQQQQQQNS...",
        "........w..N....",
        "........w..N....",
        "........w.NN....",
        "........wNN.....",
        "........NN......",
    ],
    # agimat: anting-anting amulet rod, piercing spirit orbs
    "agimat": [
        "", "", "", "", "",
        "...........CC...",
        "..nnnnNNNNCVVC..",
        "..nNNNNNNNCVVC..",
        "...........CC...",
    ],
    # sumpit: blowgun with poisoned darts
    "sumpit": [
        "", "", "", "", "", "",
        ".qQQQqQQQQqQQQQ.",
        ".qqqqqqqqqqqqqq.",
    ],
}

# ---------------------------------------------------------------- shots (8x8, drawn pointing right)
PROJECTILES = {
    "shot_arrow": [
        "........",
        "........",
        "........",
        "RqQQQQSW",
        "........",
    ],
    "shot_spirit": [
        "........",
        "..CCC...",
        ".CVVVC..",
        ".CVWVC..",
        ".CVVVC..",
        "..CCC...",
    ],
    "shot_dart": [
        "........",
        "........",
        "........",
        ".gGGGSW.",
        "........",
    ],
    "shot_enemy": [
        "........",
        "..rRr...",
        ".rRORr..",
        ".ROYOR..",
        ".rRORr..",
        "..rRr...",
    ],
}


def slash_fx(f):
    """Kampilan swing: a bright crescent pointing right (32x32)."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    px = img.load()
    for y in range(32):
        for x in range(32):
            dx, dy = x - 8, y - 15.5
            r = math.hypot(dx, dy)
            a = math.degrees(math.atan2(dy, dx))
            if 12 < r < 20 and abs(a) < 75:
                edge = (r - 12) / 8
                if edge > 0.65:
                    c, al = PAL["W"], 255
                elif edge > 0.3:
                    c, al = PAL["V"], 220
                else:
                    c, al = PAL["C"], 140
                if f == 1:
                    al = al // 2
                px[x, y] = c + (al,)
    return img

# ---------------------------------------------------------------- items
ITEMS = {
    # ginto: a gold bead, the islands' old currency
    "coin": [
        "", "", "", "",
        "......yyyy......",
        ".....yAAAAy.....",
        ".....yAYAAy.....",
        ".....yAAYAy.....",
        ".....yAAAAy.....",
        "......yyyy......",
    ],
    # alitaptap: firefly, feeds the light that powers skills
    "energy_orb": [
        "", "", "", "",
        "......w.w.......",
        ".......k........",
        "......CVC.......",
        ".......C........",
    ],
    # herb bundle, restores health
    "potion_health": [
        "", "", "",
        "......G.G.......",
        ".....GgGgG......",
        "......GGG.......",
        "......RRR.......",
        ".......q........",
        ".......q........",
        "......qq........",
    ],
}

# dambana: a roadside shrine with a carved anito figure and an offering bowl
DAMBANA = [
    "",
    "......nnnn......",
    ".....nNNNNn.....",
    ".....NENNEN.....",
    ".....NNNNNN.....",
    "......NwwN......",
    ".....nNNNNn.....",
    "....nNNyyNNn....",
    ".....NNNNNN.....",
    ".....nN..Nn.....",
    "...SSSSSSSSSS...",
    "..SsAAOsssssSS..",
    "..SsyyysssssSs..",
    "..ssssssssssss..",
]


def balangay(f):
    """Balangay: the plank boat of the islands, docked with its sail half raised (32x20)."""
    img = Image.new("RGBA", (32, 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bob = f
    # outrigger float + arms
    d.line([(3, 17 + bob), (28, 17 + bob)], fill=PAL["q"], width=2)
    d.line([(8, 12 + bob), (8, 17 + bob)], fill=PAL["n"])
    d.line([(23, 12 + bob), (23, 17 + bob)], fill=PAL["n"])
    # hull with upswept ends
    d.polygon([(1, 8 + bob), (5, 11 + bob), (26, 11 + bob), (31, 7 + bob), (28, 14 + bob), (4, 14 + bob)], fill=PAL["N"])
    d.line([(4, 12 + bob), (27, 12 + bob)], fill=PAL["n"])
    d.point([(9, 13 + bob), (15, 13 + bob), (21, 13 + bob)], fill=PAL["y"])
    # mast + square sail with a red stripe
    d.line([(15, 0 + bob), (15, 11 + bob)], fill=PAL["n"])
    d.rectangle([10, 1 + bob, 20, 8 + bob], fill=PAL["w"])
    d.rectangle([10, 4 + bob, 20, 5 + bob], fill=PAL["R"])
    d.point((21, 2 + bob), fill=PAL["A"])  # lamp
    add_outline(img)
    return img

# ---------------------------------------------------------------- island tiles
# Each island is drawn from the same parts with its own ground palette and props.
ISLANDS = {
    "port":   {"ground": (74, 66, 52), "grass": (98, 88, 66), "sand": (196, 170, 116), "deco": "lantern", "big": "pillar"},
    "pulo1":  {"ground": (62, 92, 54), "grass": (88, 140, 70), "sand": (190, 170, 110), "deco": "punso", "big": "palm"},
    "pulo2":  {"ground": (44, 70, 52), "grass": (60, 104, 64), "sand": (170, 156, 110), "deco": "banana", "big": "balete"},
    "pulo3":  {"ground": (78, 78, 70), "grass": (98, 108, 84), "sand": (150, 144, 128), "deco": "rock", "big": "boulder"},
    "pulo4":  {"ground": (40, 58, 44), "grass": (54, 84, 54), "sand": (140, 130, 100), "deco": "fern", "big": "balete"},
    "shore":  {"ground": (74, 68, 74), "grass": (92, 84, 90), "sand": (104, 96, 100), "deco": "rock", "big": "boulder"},
}


def tile_ground(theme, seed):
    rnd = random.Random(seed)
    t = ISLANDS[theme]
    img = Image.new("RGBA", (16, 16), t["ground"] + (255,))
    for _ in range(12):
        c = rnd.choice([t["grass"], tuple(max(0, v - 14) for v in t["ground"])])
        img.putpixel((rnd.randrange(16), rnd.randrange(16)), c + (255,))
    if seed % 3 == 0:
        x, y = rnd.randrange(2, 13), rnd.randrange(4, 14)
        for dx, dy in ((0, 0), (1, -1), (2, 0), (1, 0)):
            img.putpixel((x + dx, y + dy), t["grass"] + (255,))
    return img


def tile_sand(theme, seed):
    rnd = random.Random(seed)
    s = ISLANDS[theme]["sand"]
    img = Image.new("RGBA", (16, 16), s + (255,))
    for _ in range(14):
        img.putpixel((rnd.randrange(16), rnd.randrange(16)), tuple(max(0, v - 22) for v in s) + (255,))
    return img


def tile_water(seed, deep=False):
    rnd = random.Random(seed)
    base = (18, 66, 86) if not deep else (12, 44, 62)
    img = Image.new("RGBA", (16, 16), base + (255,))
    d = ImageDraw.Draw(img)
    for _ in range(3):
        x, y = rnd.randrange(0, 12), rnd.randrange(1, 15)
        d.line([(x, y), (x + rnd.randrange(2, 5), y)], fill=(40, 104, 120))
    return img


def tile_planks():
    img = Image.new("RGBA", (16, 16), PAL["N"] + (255,))
    d = ImageDraw.Draw(img)
    for y in (0, 5, 10, 15):
        d.line([(0, y), (15, y)], fill=PAL["n"])
    d.point([(3, 2), (12, 7), (6, 12)], fill=PAL["n"])
    return img


DECO = {
    # sulfur vent on Taal: yellow crust and a wisp of steam
    "vent": [
        "",
        ".......w........",
        "......w.w.......",
        ".......w..w.....",
        "......w.........",
        "...........w....",
        "....YYYYYYY.....",
        "...YyYkkkYyY....",
        "...YYkKKKkYY....",
        "....yYYYYYy.....",
    ],
    # a small brown hillock, like a Chocolate Hill in miniature
    "mound": [
        "", "", "", "", "",
        "......NNN.......",
        ".....NNNNN......",
        "....NNNNNNn.....",
        "...NNNNNNNnn....",
        "..nNNNNNNnnnn...",
    ],
    # a broken shard of limestone
    "shard": [
        "", "", "",
        "......W.........",
        ".....WS.........",
        ".....WS....S....",
        "....WSSs..WSs...",
        "....WSSs..WSs...",
        "...WSSSss.WSSs..",
        "...ssssssssssss.",
    ],
    # punso: anthill mound, home of the duwende ("tabi-tabi po")
    "punso": [
        "", "", "", "", "",
        "......NNN.......",
        ".....NNnNN......",
        "....NNNNNnN.....",
        "...NNnNNNNNN....",
        "...NNNNNnNNNn...",
        "..NNNNNNNNNNNn..",
        "..nnNNNNNNNnnn..",
        "...nnnnnnnnnn...",
    ],
    "banana": [
        "",
        "...G.....G......",
        "..GGg...GGg.....",
        ".GGGGg.GGGGg....",
        "..GGGGgGGGg..G..",
        "....GGGGGg..GGg.",
        "..GGGGqGGGGGGg..",
        ".GGg..q..GGGg...",
        "......q.........",
        "......q.........",
        "......qq........",
        ".....qqq........",
    ],
    "rock": [
        "", "", "", "", "",
        "......SSS.......",
        "....SSWSSSs.....",
        "...SSSSSSSSs....",
        "...SSSSSSSss....",
        "..SSSSSSSssss...",
        "..sSSSSSsssss...",
        "...ssssssssss...",
    ],
    "fern": [
        "", "", "",
        ".......g........",
        "..g...gGg...g...",
        "..Gg.gGGGg.gG...",
        "...GgGGgGGgG....",
        "....GGgGgGG.....",
        "..gGGGGgGGGGg...",
        ".gGG..GgG..GGg..",
        ".......g........",
    ],
    # bronze lamp post on the Tondo docks
    "lantern": [
        "",
        "......yyyy......",
        ".....yYAAYy.....",
        ".....yAYYAy.....",
        ".....yYAAYy.....",
        "......yyyy......",
        ".......y........",
        ".......y........",
        ".......y........",
        ".......y........",
        ".......y........",
        "......yyy.......",
        ".....sssss......",
    ],
}

BIG = {
    # cooled lava rock with a seam that still glows
    "lavarock": [
        "",
        "....kkkkkk......",
        "..kkKkkkkkkk....",
        ".kkkkkOkkkkKk...",
        ".kKkkkOOkkkkk...",
        "kkkkkkkOkkkkkk..",
        "kkkkkkkOOkkkKk..",
        "kkKkkkkkOkkkkk..",
        ".kkkkkkkkkkkk...",
    ],
    # burol: a Chocolate Hill, a near-perfect cone of grass
    "burol": [
        "",
        "......NNNN......",
        "....NNNGNNNn....",
        "...NNNNNNNNnn...",
        "..NNGNNNNNNnnn..",
        ".NNNNNNNGNNnnnn.",
        ".NGNNNNNNNNnnnn.",
        "NNNNNNNNNnnnnnn.",
        "nnnnnnnnnnnnnn..",
    ],
    # a limestone karst tower with greenery clinging to its top
    "karst": [
        "....GGgGG.......",
        "...GgGSSGg......",
        "...SSSSSSSG.....",
        "..WSSSSSSSs.....",
        "..WSSSsSSSs.....",
        "..WSSSSSSss.....",
        "..WSSsSSSss.....",
        ".WWSSSSSSsss....",
        ".WSSSSsSSSss....",
        "WSSSSSSSSSsss...",
    ],
    # coconut palm seen from above
    "palm": [
        "..G.........G...",
        "...GG.....GG....",
        "G...GG...GG...G.",
        ".GG..GGgGG..GG..",
        "...GGGgNgGGG....",
        "......gNNg......",
        "...GGGgNgGGG....",
        ".GG..GG.GGg.GG..",
        "G...GG...GG...G.",
        "...GG.....GG....",
        "..G..........G..",
    ],
    # balete: strangler fig, home of the kapre, roots hanging into the ground
    "balete": [
        "..gggggggggggg..",
        ".gGGgGGGGgGGGGg.",
        ".gGGGGGgGGGGgGg.",
        "..gGGGGGGGGGGg..",
        "...nNnNNnNNnN...",
        "...nNnNnnNnNn...",
        "...nNnNnnNnNn...",
        "...nNnNnnNnNn...",
        "..nnNnNnnNnNnn..",
        ".nn.nn.nn.nn.nn.",
    ],
    "boulder": [
        "",
        "....SSSSSS......",
        "..SSSWWSSSSs....",
        ".SSSSSSSSSSSs...",
        ".SSSSSSSSSSss...",
        "SSSSSSSSSSssss..",
        "sSSSSSSSSsssss..",
        "ssSSSSSSssssss..",
        ".ssssssssssss...",
    ],
    # carved post with a bronze lamp
    "pillar": [
        "",
        ".....yyyyyy.....",
        ".....yAYYAy.....",
        "......nNNn......",
        "......nENn......",
        "......nNNn......",
        "......nyyn......",
        "......nNNn......",
        "......nNNn......",
        ".....nnNNnn.....",
        "....sssssss.....",
    ],
}

# ---------------------------------------------------------------- UI icons (8x8)
UI_ICONS = {
    "heart": (8, [
        ".RR.RR..",
        "RWRRRRR.",
        "RRRRRRR.",
        "RRRRRRR.",
        ".RRRRR..",
        "..RRR...",
        "...R....",
    ]),
    # anting-anting amulet = armor
    "shield": (8, [
        "...y....",
        "..yTy...",
        ".yTCTy..",
        "yTCVCTy.",
        ".yTCTy..",
        "..yTy...",
        "...y....",
    ]),
    # lantern flame = energy (light)
    "energy": (8, [
        "...Y....",
        "..YA....",
        "..AAY...",
        ".AOAAA..",
        ".AOOAA..",
        "..AOA...",
        "..yyy...",
    ]),
    "gem": (8, [
        "..CCCC..",
        ".CWVVCC.",
        "CCVVVCCt",
        ".tCVCCt.",
        "..tCCt..",
        "...tt...",
    ]),
    "skull": (8, [
        ".HHHHH..",
        "HHHHHHH.",
        "HEEHEEH.",
        "HEEHEEH.",
        "HHHEHHH.",
        ".HHHHH..",
        ".HEHEH..",
    ]),
    "star": (8, [
        "...A....",
        "...A....",
        "AAAYAAA.",
        ".AAAAA..",
        "..AAA...",
        ".AA.AA..",
        ".A...A..",
    ]),
    "moon": (8, [
        "..HHH...",
        ".HHh....",
        "HHh.....",
        "HHh.....",
        "HHh.....",
        ".HHh....",
        "..HHH...",
    ]),
}


def circle_img(size, fill, ring, alpha=255, ring_w=2):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    c = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            r = math.hypot(x - c, y - c)
            if r <= c - ring_w + 0.3:
                px[x, y] = fill + (alpha,)
            elif r <= c + 0.3:
                px[x, y] = ring + (255,)
    return img


def diamond_img(size, fill, ring, alpha=210):
    """Buttons are diamond-cut (like a woven banig motif), not circles."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    c = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            r = abs(x - c) + abs(y - c)
            if r <= c - 2.2:
                px[x, y] = fill + (alpha,)
            elif r <= c + 0.3:
                px[x, y] = ring + (255,)
    return img


def button(icon_rows, bg, ring, size=26):
    img = diamond_img(size, bg, ring)
    icon = rows_to_img(icon_rows, 16, 16)
    img.alpha_composite(icon, ((size - 16) // 2, (size - 16) // 2))
    return img


BTN_FIRE = [  # slingshot stone
    "", "", "",
    "......AAAA......",
    ".....AYYYAA.....",
    "....AYWYAAAA....",
    "....AYYAAAAA....",
    "....AAAAAAOA....",
    "....AAAAAOOA....",
    ".....AAOOOA.....",
    "......AAAA......",
]
BTN_SKILL = [  # lightning / spirit spark
    "",
    ".........CC.....",
    "........CC......",
    ".......CC.......",
    "......CCV.......",
    ".....CCVCCCC....",
    "....CCCCVCC.....",
    "........CC......",
    ".......CC.......",
    "......CC........",
    ".....CC.........",
    "....C...........",
]
BTN_SWAP = [
    "", "",
    "......WW........",
    ".....WWW........",
    "....WWWWWWWWWW..",
    ".....WWW........",
    "......WW........",
    "",
    "........WW......",
    "........WWW.....",
    "..WWWWWWWWWW....",
    "........WWW.....",
    "........WW......",
]
BTN_PAUSE = [
    "", "", "",
    ".....WW..WW.....",
    ".....WW..WW.....",
    ".....WW..WW.....",
    ".....WW..WW.....",
    ".....WW..WW.....",
    ".....WW..WW.....",
    ".....WW..WW.....",
]


# HUD pips (diamond beads) and blessing icons for the Tagalog deities.
PIPS = {
    "pip_hp": ["...R....", "..RWR...", ".RRRRR..", "RRRRRRR.", ".RRRRR..", "..RRR...", "...R...."],
    "pip_hp_empty": ["...k....", "..kkk...", ".kkkkk..", "kkkkkkk.", ".kkkkk..", "..kkk...", "...k...."],
    "pip_armor": ["...C....", "..CVC...", ".CCCCC..", "CCCCCCC.", ".CCCCC..", "..CCC...", "...C...."],
    "pip_armor_empty": ["...t....", "..ttt...", ".ttttt..", "ttttttt.", ".ttttt..", "..ttt...", "...t...."],
}

BOONS = {
    # Apolaki, god of the sun and of war
    "apolaki": [
        "",
        ".......A........",
        "..A....A....A...",
        "...A..YYY..A....",
        "....YYYYYYY.....",
        "...YYYWYYYYY....",
        "AAYYYYYYYYYYYAA.",
        "...YYYYYYYYY....",
        "....YYYYYYY.....",
        "...A..YYY..A....",
        "..A....A....A...",
        ".......A........",
    ],
    # Mayari, goddess of the moon
    "mayari": [
        "",
        "......HHHH......",
        "....HHHh........",
        "...HHHh.........",
        "..HHHh..........",
        "..HHHh..........",
        "..HHHh.....C....",
        "..HHHh..........",
        "...HHHh.........",
        "....HHHh........",
        "......HHHH......",
    ],
    # Tala, goddess of the stars
    "tala": [
        "",
        "...........Y....",
        "..........YWY...",
        "...Y.......Y....",
        "..YWY...........",
        "...Y.....Y......",
        "........YYY.....",
        ".......YYWYY....",
        "........YYY.....",
        ".........Y......",
        "..Y.............",
        ".YWY.......Y....",
        "..Y.............",
    ],
    # Anitun Tabu, goddess of wind and rain
    "anitun_tabu": [
        "", "",
        "....wwwwww......",
        "..ww......w.....",
        ".w...wwww..w....",
        ".w..w....w.w....",
        ".w..w.ww.w.w....",
        "..w..w..w..w....",
        "...w..ww..w.....",
        "....w....w......",
        ".....wwww.......",
        "..B.....B....B..",
        ".B.....B....B...",
    ],
    # Dumakulem, guardian of the mountains
    "dumakulem": [
        "", "",
        ".......W........",
        "......WSS.......",
        ".....SSSSs......",
        "....SSSSSSs.....",
        "...SSSsSSSSs.S..",
        "..SSSsSSSSSsSSs.",
        ".SSSsSSSSSSSsSSs",
        "SSSsSSSSSSSSSsSs",
        "ssssssssssssssss",
    ],
    # Lakapati, goddess of fertility and the harvest
    "lakapati": [
        "",
        "........Y.......",
        ".......YAY......",
        "......YA.Y......",
        ".....YA..YA.....",
        "......Y.AY......",
        ".......Gq.......",
        "......G.q.G.....",
        ".....G..q..G....",
        "........q.......",
        "........q.......",
        "........q.......",
    ],
    # Aman Sinaya, goddess of the sea
    "aman_sinaya": [
        "", "", "",
        "....TTT.........",
        "...TCCCT........",
        "..TC..CT...TT...",
        ".TC....TTTTCCT..",
        ".TC...TCCCCC.T..",
        "TTTTTTTTTTTTTTTT",
        "tttttttttttttttt",
        "TTTTTTTTTTTTTTTT",
    ],
    # Lakan Bakod, protector of fences and of what they keep safe
    "lakan_bakod": [
        "", "",
        "..Q...Q...Q...Q.",
        ".QQQ.QQQ.QQQ.QQQ",
        ".QqQ.QqQ.QqQ.QqQ",
        "nnnnnnnnnnnnnnnn",
        ".QqQ.QqQ.QqQ.QqQ",
        ".QqQ.QqQ.QqQ.QqQ",
        "nnnnnnnnnnnnnnnn",
        ".QqQ.QqQ.QqQ.QqQ",
        ".qqq.qqq.qqq.qqq",
    ],
}

BTN_ATTACK = [  # crossed blades
    "",
    ".W............W.",
    "..W..........W..",
    "...W........W...",
    "....W......W....",
    ".....W....W.....",
    "......W..W......",
    ".......WW.......",
    ".......WW.......",
    "......y..y......",
    ".....y....y.....",
    "....yy....yy....",
]
BTN_DODGE = [  # gust of wind
    "", "",
    "..WWWWWWWW......",
    "..........W.....",
    "....WWWWWW......",
    "",
    ".WWWWWWWWWWW....",
    "............W...",
    ".....WWWWWWW....",
    "",
    "...WWWWWW.......",
    ".........W......",
]
# Each hero's skill gets its own mark on the skill button (the frame stays the same for all).
SKILL_ICONS = {
    "kidlat": [  # Bagyo: the whirl, with his lightning at its heart
        "",
        ".....WWWWWW.....",
        "...WW......W....",
        "..W..........C..",
        ".W.......YY..C..",
        ".W......YY......",
        "W......YY.....W.",
        "W.....YYYYY...W.",
        "W.......YY....W.",
        "......YY......W.",
        "..C..YY......W..",
        "..C..Y......W...",
        "....W......WW...",
        ".....WWWWWW.....",
    ],
    "liksi": [  # Ulan ng Pana: arrows in every direction
        "",
        ".......G........",
        "..G....W....G...",
        "...W...W...W....",
        "....W..W..W.....",
        ".....W.W.W......",
        "......NNN.......",
        ".GWWWWNYNWWWWG..",
        "......NNN.......",
        ".....W.W.W......",
        "....W..W..W.....",
        "...W...W...W....",
        "..G....W....G...",
        ".......G........",
    ],
    "mayumi": [  # Anito Ring: a ring of spirit orbs
        "",
        "......CC........",
        "..CC..VC..CC....",
        "..VC......VC....",
        "................",
        "CC.....T.....CC.",
        "VC....TCT....VC.",
        "......CVC.......",
        ".......T........",
        "................",
        "..CC......CC....",
        "..VC..CC..VC....",
        "......VC........",
    ],
    "amihan": [  # Tambal: a healing leaf and the cross
        "", "",
        "........GG......",
        ".......GGGG.....",
        "......GGgGGG....",
        ".....GGgGGGG....",
        "....GGgGGWGG....",
        "....GgGGWWWG....",
        "....gGGGGWGG....",
        "...g.GGGGGG.....",
        "..g...GGGG......",
        ".g..............",
    ],
    "banog": [  # Kalasag: the long shield
        "",
        "....yyyyyyy.....",
        "...yRRRRRRRy....",
        "...yRrRRRrRy....",
        "...yRRRYRRRy....",
        "...yRRYAYRRy....",
        "...yRRRYRRRy....",
        "...yRrRRRrRy....",
        "...yRRRRRRRy....",
        "....yRRRRRy.....",
        ".....yRRRy......",
        "......yyy.......",
    ],
    "alon": [  # Kanyon: three shells bursting
        "",
        "..........O.....",
        "....Y....OYO....",
        "...YAY....O.....",
        "....Y...........",
        "................",
        ".......SSSS.....",
        "......SWSSSs....",
        "......SSSSSs....",
        "...O..SSSSss....",
        "..OYO..ssss.....",
        "...O............",
    ],
    "dalisay": [  # Tagunggo: the gong and its blast
        "",
        "..M..........M..",
        ".M...yyyyyy...M.",
        "M...yAAAAAAy...M",
        "M..yAAyyyyAAy..M",
        "M..yAyYYYYyAy..M",
        "M..yAyYWYYyAy..M",
        "M..yAyYYYYyAy..M",
        "M..yAAyyyyAAy..M",
        "M...yAAAAAAy...M",
        ".M...yyyyyy...M.",
        "..M..........M..",
    ],
    "hiraya": [  # Lambat: the thrown net
        "",
        "......wwww......",
        "....w.w..w.w....",
        "...wwwwwwwwww...",
        "..w..w.w..w..w..",
        "..wwwwwwwwwwww..",
        "..w..w.w..w..w..",
        "..wwwwwwwwwwww..",
        "...w.w.w..w.w...",
        "....wwwwwwww....",
        "....S.S..S.S....",
    ],
    "lamang": [  # Asong Puti: the white dog's paw
        "", "",
        "....WW....WW....",
        "....WW....WW....",
        "..WW..........WW",
        "..WW..........WW",
        ".......WW.......",
        ".....WWWWWW.....",
        "....WWWWWWWW....",
        "....WWWWWWWW....",
        ".....WWW.WWW....",
    ],
    "urduja": [  # Sigaw ng Hukbo: the war banner
        "",
        "...y............",
        "...NRRRRRRR.....",
        "...NRRRYRRRRR...",
        "...NRRYAYRRR....",
        "...NRRRYRRRRR...",
        "...NRRRRRRR.....",
        "...N............",
        "...N............",
        "...N............",
        "...N............",
        "...n............",
    ],
}


BTN_LIGHT = [  # rising sun of power
    "",
    ".......Y........",
    "...Y...Y...Y....",
    "....Y.....Y.....",
    "......YYY.......",
    "..YY.YYWYY.YY...",
    "......YYY.......",
    "....Y.....Y.....",
    "...Y...Y...Y....",
    ".......Y........",
]


def medallion(size=40):
    """Gold diamond frame around the hero portrait in the HUD."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    c = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            r = abs(x - c) + abs(y - c)
            if c - 4 < r <= c - 1.5:
                px[x, y] = PAL["A"] + (255,)
            elif c - 1.5 < r <= c + 0.3:
                px[x, y] = PAL["y"] + (255,)
            elif r <= c - 4:
                px[x, y] = (16, 38, 44, 230)
    return img

# ---------------------------------------------------------------- display font (6x8, chunky)
FONT = {
    "A": ["011110", "110011", "110011", "111111", "110011", "110011", "110011"],
    "B": ["111110", "110011", "110011", "111110", "110011", "110011", "111110"],
    "D": ["111100", "110110", "110011", "110011", "110011", "110110", "111100"],
    "E": ["111111", "110000", "110000", "111110", "110000", "110000", "111111"],
    "F": ["111111", "110000", "110000", "111110", "110000", "110000", "110000"],
    "H": ["110011", "110011", "110011", "111111", "110011", "110011", "110011"],
    "K": ["110011", "110110", "111100", "111000", "111100", "110110", "110011"],
    "N": ["110011", "111011", "111111", "110111", "110011", "110011", "110011"],
    "R": ["111110", "110011", "110011", "111110", "111100", "110110", "110011"],
    "S": ["011111", "110000", "110000", "011110", "000011", "000011", "111110"],
    "T": ["111111", "001100", "001100", "001100", "001100", "001100", "001100"],
    "I": ["111111", "001100", "001100", "001100", "001100", "001100", "111111"],
    "U": ["110011", "110011", "110011", "110011", "110011", "110011", "011110"],
    "Y": ["110011", "110011", "011110", "001100", "001100", "001100", "001100"],
    "!": ["001100", "001100", "001100", "001100", "001100", "000000", "001100"],
    " ": ["000000"] * 7,
}


def text_img(text, scale, top, bottom, shadow=PAL["K"], depth=2):
    gw = 7  # glyph advance
    w = len(text) * gw * scale + 2
    h = 7 * scale + 2 + depth
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for i, ch in enumerate(text):
        for gy, row in enumerate(FONT[ch]):
            for gx, bit in enumerate(row):
                if bit != "1":
                    continue
                for sy in range(scale):
                    for sx in range(scale):
                        x = 1 + i * gw * scale + gx * scale + sx
                        y = 1 + gy * scale + sy
                        t = (gy * scale + sy) / (7 * scale - 1)
                        c = tuple(int(top[k] + (bottom[k] - top[k]) * t) for k in range(3))
                        px[x, y] = c + (255,)
    base = img.copy()
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    deep = tuple(int(c * 0.45) for c in bottom)
    for dy in range(depth, 0, -1):  # extruded 3D edge
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        lp, bp = layer.load(), base.load()
        for y in range(h - dy):
            for x in range(w):
                if bp[x, y][3]:
                    lp[x, y + dy] = deep + (255,)
        out.alpha_composite(layer)
    out.alpha_composite(base)
    add_outline(out, shadow)
    return out


FONT.update({
    "M": ["110011", "111111", "111111", "110011", "110011", "110011", "110011"],
    "L": ["110000", "110000", "110000", "110000", "110000", "110000", "111111"],
    "O": ["011110", "110011", "110011", "110011", "110011", "110011", "011110"],
    "G": ["011111", "110000", "110000", "110111", "110011", "110011", "011111"],
})


BAYBAYIN_TTF = os.path.join(ROOT, "node_modules", "@expo-google-fonts", "noto-sans-tagalog",
                            "400Regular", "NotoSansTagalog_400Regular.ttf")


def baybayin_img(text, size, color, outline=PAL["K"]):
    """Render Baybayin script with the Noto Sans Tagalog face, snapped to pixels."""
    from PIL import ImageFont
    font = ImageFont.truetype(BAYBAYIN_TTF, size * 4)
    probe = Image.new("L", (size * 4 * len(text) + 40, size * 8), 0)
    ImageDraw.Draw(probe).text((10, size), text, font=font, fill=255)
    box = probe.getbbox()
    probe = probe.crop(box).resize(((box[2] - box[0]) // 4 + 1, (box[3] - box[1]) // 4 + 1), Image.BILINEAR)
    img = Image.new("RGBA", (probe.width + 4, probe.height + 4), (0, 0, 0, 0))
    pp, px = probe.load(), img.load()
    for y in range(probe.height):
        for x in range(probe.width):
            if pp[x, y] > 90:
                px[x + 2, y + 2] = color + (255,)
    add_outline(img, outline)
    return img

# ---------------------------------------------------------------- scene helpers (320x180)
def dither_gradient(img, top, bottom, y0, y1):
    px = img.load()
    bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    steps = 6
    cols = [tuple(int(top[k] + (bottom[k] - top[k]) * i / (steps - 1)) for k in range(3))
            for i in range(steps)]
    for y in range(y0, y1):
        t = (y - y0) / max(1, (y1 - y0 - 1)) * (steps - 1)
        i = int(t)
        frac = t - i
        for x in range(img.width):
            j = i + (1 if frac * 16 > bayer[y % 4][x % 4] else 0)
            px[x, y] = cols[min(j, steps - 1)] + (255,)


def stars(img, n, seed, y_max):
    rnd = random.Random(seed)
    px = img.load()
    for _ in range(n):
        x, y = rnd.randrange(img.width), rnd.randrange(y_max)
        px[x, y] = rnd.choice([(255, 255, 240), (190, 240, 230), (255, 230, 170)]) + (255,)


def glow_disc(img, cx, cy, r, color, rings=((10, 26), (6, 44), (3, 70))):
    for gr, a in rings:
        g = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(g).ellipse([cx - r - gr, cy - r - gr, cx + r + gr, cy + r + gr], fill=color + (a,))
        img.alpha_composite(g)


def moon(img, cx, cy, r, color=(240, 236, 206), shade=(206, 200, 168)):
    glow_disc(img, cx, cy, r, color)
    d = ImageDraw.Draw(img)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    for (ox, oy, cr) in ((-8, -5, 5), (6, 4, 4), (-3, 10, 3), (10, -9, 2)):
        d.ellipse([cx + ox - cr, cy + oy - cr, cx + ox + cr, cy + oy + cr], fill=shade)


def serpent_arc(img, cx, cy, r, a0, a1, width, color, fin):
    """A coiling Bakunawa body drawn as thick dots along an arc."""
    d = ImageDraw.Draw(img)
    steps = int(abs(a1 - a0) * r)
    for i in range(steps):
        a = a0 + (a1 - a0) * i / steps
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
        w = width * (0.45 + 0.55 * math.sin(math.pi * i / steps))
        d.ellipse([x - w, y - w, x + w, y + w], fill=color)
        if i % 9 == 0:
            d.polygon([(x, y - w), (x - 3, y - w - 4), (x + 2, y - w)], fill=fin)
    return cx + math.cos(a1) * r, cy + math.sin(a1) * r


def palm(img, x, base, h, color, lean=1):
    d = ImageDraw.Draw(img)
    top = (x + lean * 8, base - h)
    for i in range(h):  # curved trunk
        t = i / h
        tx = x + lean * 8 * t * t
        d.rectangle([tx, base - i, tx + 2, base - i], fill=color)
    tx, ty = top
    for ang in (-2.6, -2.0, -1.2, -0.5, 0.2, 0.7):  # fronds
        for j in range(16):
            fx = tx + math.cos(ang) * j * 1.2
            fy = ty + math.sin(ang) * j * 0.9 + (j * j) * 0.035
            d.rectangle([fx, fy, fx + 1, fy + 1], fill=color)


def nipa_hut(img, x, base, w, color, window):
    """Bahay kubo on stilts with a steep thatched roof."""
    d = ImageDraw.Draw(img)
    h = w * 0.55
    floor = base - w * 0.32
    for sx in (x + 2, x + w // 2, x + w - 4):  # stilts
        d.rectangle([sx, floor, sx + 1, base], fill=color)
    d.rectangle([x, floor - h, x + w, floor], fill=color)
    d.polygon([(x - 6, floor - h + 2), (x + w / 2, floor - h - w * 0.55), (x + w + 6, floor - h + 2)], fill=color)
    d.rectangle([x + w * 0.3, floor - h * 0.7, x + w * 0.3 + 4, floor - h * 0.7 + 4], fill=window)
    d.rectangle([x + w * 0.62, floor - h * 0.7, x + w * 0.62 + 4, floor - h * 0.7 + 4], fill=window)
    # ladder
    d.line([(x + w * 0.45, floor), (x + w * 0.4, base)], fill=color)
    d.line([(x + w * 0.55, floor), (x + w * 0.5, base)], fill=color)


def fireflies(img, n, seed, y0, y1, color=(200, 255, 140)):
    rnd = random.Random(seed)
    px = img.load()
    for _ in range(n):
        x, y = rnd.randrange(img.width), rnd.randrange(y0, y1)
        px[x, y] = color + (255,)
        if rnd.random() < 0.4 and x + 1 < img.width:
            px[x + 1, y] = tuple(c // 2 for c in color) + (255,)


def ground(img, y, top, body, seed):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    d.rectangle([0, y, img.width, img.height], fill=body)
    for x in range(img.width):
        gh = rnd.choice([0, 1, 1, 2, 3, 4])
        d.line([(x, y - gh), (x, y + 1)], fill=top)


# ---------------------------------------------------------------- screens


def select_bg():
    """Inside a bahay kubo: woven sawali walls, bamboo slat floor, gasera lamps."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    px = img.load()
    for y in range(0, 116):
        for x in range(320):
            cell = ((x // 4) + (y // 4)) % 2
            band = (y % 4 == 0) if cell else (x % 4 == 0)
            c = (112, 92, 52) if cell else (128, 106, 60)
            if band:
                c = (78, 62, 36)
            px[x, y] = c + (255,)
    d = ImageDraw.Draw(img)
    for x in range(0, 320, 64):  # posts
        d.rectangle([x, 0, x + 5, 116], fill=PAL["n"])
        d.line([(x + 5, 0), (x + 5, 116)], fill=(60, 36, 20))
    for y in range(116, 180, 6):  # floor slats
        d.rectangle([0, y, 320, y + 4], fill=PAL["q"])
        d.line([(0, y + 5), (320, y + 5)], fill=(70, 66, 30))
    # capiz window with the night outside
    d.rectangle([128, 14, 192, 70], fill=PAL["n"])
    for gy in range(3):
        for gx in range(4):
            x0, y0 = 132 + gx * 15, 18 + gy * 17
            d.rectangle([x0, y0, x0 + 12, y0 + 14], fill=(30, 80, 96))
    d.ellipse([170, 22, 182, 34], fill=(240, 236, 206))
    # hanging gasera lamps with warm glow
    for lx in (52, 268):
        g = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(g).ellipse([lx - 40, 2, lx + 40, 82], fill=(255, 180, 80, 46))
        img.alpha_composite(g)
        d.line([(lx, 0), (lx, 26)], fill=(40, 30, 20))
        d.rectangle([lx - 4, 26, lx + 4, 36], fill=PAL["y"])
        d.rectangle([lx - 2, 28, lx + 2, 33], fill=PAL["Y"])
    # vignette
    vign = Image.new("RGBA", img.size, (0, 0, 0, 0))
    vp = vign.load()
    for y in range(180):
        for x in range(320):
            dx, dy = (x - 160) / 160, (y - 90) / 90
            vp[x, y] = (6, 12, 16, max(0, min(180, int((dx * dx + dy * dy - 0.4) * 230))))
    img.alpha_composite(vign)
    return img


def defeat_bg():
    """The moon is swallowed: black disc with a blood-red rim over the barrio."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (8, 4, 8), (70, 16, 20), 0, 180)
    stars(img, 40, 11, 90)
    glow_disc(img, 160, 54, 26, (200, 40, 40), ((14, 30), (8, 50), (3, 90)))
    d = ImageDraw.Draw(img)
    d.ellipse([134, 28, 186, 80], fill=(10, 6, 8))
    serpent_arc(img, 160, 54, 34, 0.3, 2.9, 4, (24, 8, 12), (90, 20, 24))
    for x in range(320):
        hh = 6 * math.sin(x * 0.04 + 2)
        d.line([(x, 140 - hh), (x, 180)], fill=(26, 8, 12))
    for px_, h, lean in ((30, 50, 1), (270, 60, -1), (300, 40, 1)):
        palm(img, px_, 152, h, (14, 4, 8), lean)
    nipa_hut(img, 90, 154, 30, (16, 6, 10), (60, 20, 20))
    nipa_hut(img, 200, 154, 34, (16, 6, 10), (60, 20, 20))
    ground(img, 152, (36, 14, 18), (12, 4, 8), 13)
    return img


# ---------------------------------------------------------------- islands (maps)
ROOM_W, ROOM_H = 22, 13  # tiles
FLOOR, WALL, CRATE, PILLAR, WATER = 0, 1, 2, 3, 4


def make_island(seed, kind):
    """An island blob in the sea. Walking stops at the water; shots fly over it."""
    rnd = random.Random(seed)
    g = [[WATER] * ROOM_W for _ in range(ROOM_H)]
    cx, cy = ROOM_W // 2, ROOM_H // 2 + 1
    ph = [rnd.random() * 6.28 for _ in range(3)]
    for y in range(ROOM_H):
        for x in range(ROOM_W):
            a = math.atan2(y - cy, x - cx)
            wob = 0.12 * math.sin(3 * a + ph[0]) + 0.08 * math.sin(5 * a + ph[1]) + 0.05 * math.sin(7 * a + ph[2])
            rx, ry = 10.6, 5.4
            if ((x - cx + 0.5) / rx) ** 2 + ((y - cy + 0.5) / ry) ** 2 < 1 + wob:
                g[y][x] = FLOOR
    # the landing beach (left) and the dock (right) along the centre row
    for x in range(1, ROOM_W - 1):
        g[cy][x] = FLOOR
    for y in (cy - 1, cy + 1):
        for x in (1, 2, ROOM_W - 3, ROOM_W - 2):
            g[y][x] = FLOOR
    g[cy][ROOM_W - 1] = WATER  # the boat floats here

    def free(x, y):
        if g[y][x] != FLOOR:
            return False
        if x <= 3 or x >= ROOM_W - 4 or (cx - 1 <= x <= cx + 2 and abs(y - cy) <= 1) or y == cy:
            return False
        return 2 < y < ROOM_H - 2

    if kind in ("shore", "arena"):  # boss grounds: open, with four pillars of cover
        for (x, y) in ((5, 4), (16, 4), (5, 10), (16, 10)):
            if g[y][x] == FLOOR:
                g[y][x] = PILLAR
    elif kind == "port":
        for (x, y) in ((7, 5), (15, 5), (7, 9), (15, 9)):
            if g[y][x] == FLOOR:
                g[y][x] = PILLAR
    else:
        for _ in range(rnd.randint(5, 8)):
            x, y = rnd.randrange(4, ROOM_W - 4), rnd.randrange(3, ROOM_H - 2)
            t = rnd.choice([CRATE, CRATE, PILLAR])
            shape = rnd.choice([[(0, 0)], [(0, 0), (1, 0)], [(0, 0), (0, 1)], [(0, 0), (1, 1)]])
            for dx, dy in shape:
                if 0 <= y + dy < ROOM_H and 0 <= x + dx < ROOM_W and free(x + dx, y + dy):
                    g[y + dy][x + dx] = t
    # every walkable tile must be reachable from the landing beach
    seen, stack = {(2, cy)}, [(2, cy)]
    while stack:
        x, y = stack.pop()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < ROOM_W and 0 <= ny < ROOM_H and (nx, ny) not in seen and g[ny][nx] == FLOOR:
                seen.add((nx, ny))
                stack.append((nx, ny))
    for y in range(ROOM_H):
        for x in range(ROOM_W):
            if g[y][x] == FLOOR and (x, y) not in seen:
                g[y][x] = WATER
    return g


def render_island(g, seed, theme):
    rnd = random.Random(seed)
    img = Image.new("RGBA", (ROOM_W * 16, ROOM_H * 16), (0, 0, 0, 255))
    deco = rows_to_img(DECO[ISLANDS[theme]["deco"]])
    big = rows_to_img(BIG[ISLANDS[theme]["big"]])
    # landmark islands draw their big obstacles at double size, rising above the tile they block
    tall = theme in ("bohol", "palawan", "taal")
    big2 = up(big, 2) if tall else None
    talls = []

    def land(x, y):
        return 0 <= x < ROOM_W and 0 <= y < ROOM_H and g[y][x] != WATER

    for y in range(ROOM_H):
        for x in range(ROOM_W):
            pos = (x * 16, y * 16)
            if g[y][x] == WATER:
                near = any(land(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
                img.alpha_composite(tile_water(rnd.randrange(999), deep=not near), pos)
                continue
            coast = any(not land(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if theme == "port" and abs(y - (ROOM_H // 2 + 1)) <= 1 and x >= ROOM_W - 4:
                img.alpha_composite(tile_planks(), pos)
            elif coast:
                img.alpha_composite(tile_sand(theme, rnd.randrange(999)), pos)
            else:
                img.alpha_composite(tile_ground(theme, rnd.randrange(999)), pos)
            if g[y][x] == FLOOR and rnd.random() < 0.16:  # ambient detail, does not block
                dx, dy = pos[0] + rnd.randrange(3, 12), pos[1] + rnd.randrange(3, 12)
                kind = rnd.random()
                if coast:
                    img.putpixel((dx, dy), (236, 226, 214, 255))          # shell
                    img.putpixel((dx + 1, dy), (200, 170, 160, 255))
                elif kind < 0.4:
                    for c, (ox, oy) in ((PAL["M"], (0, 0)), (PAL["Y"], (1, 0)), (PAL["M"], (2, 0)), (PAL["g"], (1, 1))):
                        img.putpixel((dx + ox, dy + oy), c + (255,))      # wildflowers
                else:
                    for ox in range(3):
                        for oy in range(2 + (ox % 2)):
                            img.putpixel((dx + ox * 2, dy - oy), ISLANDS[theme]["grass"] + (255,))  # tall grass
            if g[y][x] == CRATE:
                img.alpha_composite(deco, pos)
            elif g[y][x] == PILLAR:
                if tall:
                    talls.append(pos)
                else:
                    img.alpha_composite(big, pos)
    for pos in sorted(talls, key=lambda p: p[1]):  # back to front
        img.alpha_composite(big2, (pos[0] - 8, max(0, pos[1] - 16)))
    # surf: a light line wherever land meets water
    px = img.load()
    for y in range(ROOM_H):
        for x in range(ROOM_W):
            if g[y][x] != WATER:
                continue
            for dx, dy, edge in ((0, -1, "top"), (0, 1, "bottom"), (-1, 0, "left"), (1, 0, "right")):
                if land(x + dx, y + dy):
                    for i in range(16):
                        if rnd.random() < 0.75:
                            if edge == "top":
                                px[x * 16 + i, y * 16] = (190, 230, 230, 255)
                            elif edge == "bottom":
                                px[x * 16 + i, y * 16 + 15] = (190, 230, 230, 255)
                            elif edge == "left":
                                px[x * 16, y * 16 + i] = (190, 230, 230, 255)
                            else:
                                px[x * 16 + 15, y * 16 + i] = (190, 230, 230, 255)
    if theme == "shore":  # red tide tint over the water
        fx = Image.new("RGBA", img.size, (0, 0, 0, 0))
        fp = fx.load()
        for y in range(ROOM_H):
            for x in range(ROOM_W):
                if g[y][x] == WATER:
                    for yy in range(16):
                        for xx in range(16):
                            fp[x * 16 + xx, y * 16 + yy] = (150, 20, 30, 120)
        img.alpha_composite(fx)
    return img

# ---------------------------------------------------------------- app icon / splash / brand
def hero_frame(name, f):
    h = HEROES[name]
    return rows_to_img(h["body"] + [h["legs"][f]])


def app_icon():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    img.alpha_composite(diamond_img(32, (30, 16, 34), PAL["A"], alpha=255))
    d = ImageDraw.Draw(img)
    d.ellipse([18, 5, 26, 13], fill=(214, 120, 96))
    d.ellipse([21, 4, 28, 12], fill=(30, 16, 34))
    img.alpha_composite(hero_frame("kidlat", 0), (8, 10))
    return img


def brand_sheet():
    W, H = 320, 210
    img = Image.new("RGBA", (W, H), (14, 12, 28, 255))
    logo = text_img("MAHARLIKA", 3, (255, 232, 130), (210, 110, 40))
    img.alpha_composite(logo, ((W - logo.width) // 2, 8))
    bay = baybayin_img("ᜋᜑᜇ᜔ᜎᜒᜃ", 9, (230, 200, 120))
    img.alpha_composite(bay, ((W - bay.width) // 2, 36))
    d = ImageDraw.Draw(img)
    sw = ["K", "t", "T", "C", "A", "y", "O", "R", "Q", "G", "N", "H"]
    for i, k in enumerate(sw):
        x = 22 + i * 24
        d.rectangle([x, 58, x + 18, 70], fill=PAL[k], outline=(0, 0, 0))
    for i, name in enumerate(FOUR):
        img.alpha_composite(up(hero_frame(name, 0), 3), (12 + i * 50, 80))
    img.alpha_composite(up(rows_to_img(HALIYA), 3), (214, 80))
    img.alpha_composite(up(balangay(0), 2), (260, 96))
    for i, name in enumerate(list(ENEMIES)[:4]):  # the original four; the campaign adds more
        img.alpha_composite(up(rows_to_img(ENEMIES[name][0]), 2), (16 + i * 40, 150))
    img.alpha_composite(up(bakunawa_frame(1), 2), (184, 138))
    return img

# ---------------------------------------------------------------- story cast: Haliya, portraits, props
# Haliya: the Bicolano masked goddess of moonlight, sworn enemy of the Bakunawa.
HALIYA = [
    "",
    "......DDDD......",
    ".....DDDDDD.....",
    "....DDYYYYDD....",
    "....DYAYYAYD....",
    "....DYYYYYYD....",
    "....DDYyyYDD....",
    "....DD.FF.DD....",
    "...DDHHHHHHDD...",
    "...DHHHHHHHHD...",
    "..FHHHHYHHHHHF..",
    "...HHHHHHHHHH...",
    "...hHHHHHHHHh...",
    "...hhhhhhhhhh...",
    "....hh....hh....",
]

# ---------------------------------------------------------------- villagers (island locals, the tindera)
# One body, swappable heads. Letters: h hair/hat, s skin, e eyes, t top, p bottom, a accent.
VILLAGER_HEADS = {
    "short": ["", ".....hhhhhh.....", "....hhhhhhhh....", "....hssssssh....", "....sesssess....", "....ssssssss....", ".....ssaass....."],
    "long": ["", ".....hhhhhh.....", "....hhhhhhhh....", "...hhssssssh....", "...hsesssesh....", "...hssssssshh...", "...hh.ssss.hh..."],
    "salakot": ["......aaa.......", "....aaaaaaa.....", "..aaaaaaaaaaa...", "....ssssssss....", "....sesssess....", "....ssssssss....", ".....ssaass....."],
    "wrap": ["", ".....aaaaaa.....", "....aaaaaaaa....", "....aasssssa....", "....sesssess....", "....ssssssss....", ".....ssaass....."],
    "elder": ["", ".....hhhhhh.....", "....hhsssshh....", "....hssssssh....", "....sesssess....", "....ssssssss....", ".....shhhhs....."],
}
VILLAGER_BODY = [
    "......ssss......",
    "....tttttttt....",
    "...tttttttttt...",
    "..sttttttttts...",
    "...tttttttttt...",
    "....pppppppp....",
    "....pppppppp....",
    "....ss....ss....",
]


def villager(head, hair, top, bottom, accent, frame=0):
    rows = VILLAGER_HEADS[head] + VILLAGER_BODY
    if frame:  # a small idle bob: shift the head down one row
        rows = [rows[0]] + rows[:6] + rows[7:]
    colors = {"h": hair, "s": "F", "e": "E", "t": top, "p": bottom, "a": accent}
    return rows_to_img(["".join(colors.get(c, c) for c in r) for r in rows])


# who stands on each island, and the tindera who sells along the shore
VILLAGERS = {
    "tonyo": ("salakot", "D", "w", "n", "Q"),      # Punso farmer
    "pilar": ("long", "D", "M", "r", "R"),         # Bohol vendor
    "sela": ("elder", "H", "w", "t", "A"),         # Siquijor mananambal
    "amil": ("wrap", "D", "B", "b", "Y"),          # Sulu elder
    "berto": ("short", "D", "G", "n", "A"),        # Banahaw guide
    "dulnuan": ("elder", "H", "R", "D", "A"),      # Ifugao elder
    "celso": ("short", "D", "T", "n", "A"),        # Taal fisher
    "tala": ("long", "D", "Q", "g", "M"),          # Palawan Tagbanua girl
    "esteban": ("elder", "H", "N", "n", "A"),      # Ibalong woodcutter
    "nena": ("wrap", "D", "O", "R", "R"),          # the tindera
}

AGUNG = [
    "",
    ".QQQQQQQQQQQQQQ.",
    ".Q.....nn.....Q.",
    ".Q....yyyy....Q.",
    ".Q...yAAAAy...Q.",
    ".Q..yAAyyAAy..Q.",
    ".Q..yAyYYyAy..Q.",
    ".Q..yAyYYyAy..Q.",
    ".Q..yAAyyAAy..Q.",
    ".Q...yAAAAy...Q.",
    ".Q....yyyy....Q.",
    ".Q............Q.",
    ".q............q.",
    ".q............q.",
    ".qq..........qq.",
]

# ---------------------------------------------------------------- what beats the great spirits
# The Aswang's salt (a sack of asin, and the salt spilled from it), the Mambabarang's bamboo tube
# (bumbong) whole, cracked and broken, the beetles that guard him, and the note of Oryol's song.
ASIN_SAKO = [
    "",
    "",
    "......n..n......",
    ".......nn.......",
    "......qnnq......",
    ".....qWHWWq.....",
    "....qWWWHWWq....",
    "...QQwWWWWwQQ...",
    "..QQQQwwwwQQQQ..",
    "..QqQQQQQQQQqQ..",
    "..QRRRRRRRRRRQ..",
    "..QQQQqQQqQQQQ..",
    "..QqQQQQQQQQqQ..",
    "...QQQQQQQQQQ...",
    "....qqqqqqqq....",
]

BUMBONG = [
    "",
    "......gGGg......",
    ".....gGGGGg.....",
    "......nnnn......",
    ".....QYQQQq.....",
    ".....QYQQQq.....",
    ".....QQQQQq.....",
    ".....qqqqqq.....",
    ".....QYQQQq.....",
    ".....QYQQQq.....",
    ".....QQQQQq.....",
    ".....qqqqqq.....",
    ".....QYQQQq.....",
    ".....QQQQQq.....",
    "....qQQQQQqq....",
]

BUMBONG_CRACKED = [
    "",
    "..........gGg...",
    ".......nngGGg...",
    "......nnnn.g....",
    ".....QYQKQq.....",
    ".....QYKXKq.....",
    ".....QQKQQq.....",
    ".....qqqKqq.....",
    ".....QYQKXq.....",
    ".....QYKXKq.....",
    ".....QQQKQq.....",
    ".....qqqqKq.....",
    ".....QYQQKq.....",
    ".....QQQQQq.....",
    "....qQQQQQqq....",
]

BUMBONG_STUMP = [
    "", "", "", "", "", "", "",
    "................",
    "......Q..Q......",
    ".....QYQQQq.....",
    ".....QYQKQq.....",
    ".....qqqqqq.....",
    "..g..QYQQQq.....",
    ".gGg.QQQQQq..Qq.",
    "....qQQQQQqq.q..",
]

SALAGUBANG = [  # a scarab of the Mambabarang's guard, seen from above, 8x8 (legs drawn, no outline)
    "..K..K..",
    "...KK...",
    "K.KggK.K",
    ".KCGgGK.",
    "K.GGgGK.",
    ".KGGgG.K",
    "K.KggK..",
    "...KK...",
]

NOTA = [  # a note of Oryol's song, 8x8
    "...CCC..",
    "...CVCC.",
    "...C..C.",
    "...C....",
    "...C....",
    ".CCC....",
    "CVVC....",
    ".CC.....",
]


def asin_kalat():
    """Salt spilled in a ring on the ground: grains thick at the rim, a few inside. 40x24."""
    rnd = random.Random(7)
    img = Image.new("RGBA", (40, 24), (0, 0, 0, 0))
    px = img.load()
    for i in range(360):
        a = rnd.uniform(0, math.tau)
        rim = i % 5 != 0  # four grains in five lie in the circle's line, the rest scattered inside
        k = rnd.uniform(0.86, 1.0) if rim else rnd.uniform(0.0, 0.8)
        x = int(round(20 + math.cos(a) * 18.5 * k))
        y = int(round(12 + math.sin(a) * 10.5 * k))
        if 0 <= x < 40 and 0 <= y < 24:
            px[x, y] = rnd.choice([PAL["W"], PAL["W"], PAL["H"], PAL["w"]]) + (240 if rim else 120,)
    return img


def boss_props():
    save(rows_to_img(ASIN_SAKO), "sprites/deco/asin_sako.png")
    save(asin_kalat(), "sprites/deco/asin_kalat.png", 4)
    save(rows_to_img(BUMBONG), "sprites/deco/bumbong_0.png")
    save(rows_to_img(BUMBONG_CRACKED), "sprites/deco/bumbong_1.png")
    save(rows_to_img(BUMBONG_STUMP), "sprites/deco/bumbong_2.png")
    save(rows_to_img(SALAGUBANG, 8, 8, outline=False), "sprites/fx/salagubang.png")
    save(rows_to_img(NOTA, 8, 8), "sprites/fx/nota.png")


# ---------------------------------------------------------------- forged weapons
# Every weapon also comes forged in five metals, found as loot: 30 weapons x 5 forges = 150 more.
# Metal parts are recast in the forge's colour; wood, bamboo and cord take a little of it too, so even
# a bow or a blowgun reads as gold or star-iron. The three rarest glow.
FORGES = {
    #            ramp (dark, mid, light)                          blend  glint            halo
    "tanso":     ([(110, 62, 30), (176, 104, 52), (226, 150, 86)], 0.30, None,            None),
    "pilak":     ([(112, 124, 146), (188, 202, 222), (246, 250, 255)], 0.35, None,        None),
    "ginto":     ([(150, 96, 18), (232, 170, 40), (255, 228, 120)], 0.45, PAL["W"],      (255, 210, 90)),
    "bulalakaw": ([(48, 36, 88), (96, 76, 162), (172, 152, 238)], 0.50, PAL["Y"],         (150, 120, 255)),
    "diwata":    ([(36, 132, 132), (130, 238, 214), (220, 255, 242)], 0.45, PAL["V"],     (130, 238, 214)),
}


def forge_weapon(base, forge):
    """Recast a 16x16 weapon in a forge's metal."""
    ramp, blend, glint, halo = FORGES[forge]
    img = base.copy()
    px = img.load()
    w, h = img.size
    lit = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0 or (r, g, b) == PAL["K"]:
                continue
            mx, mn = max(r, g, b), min(r, g, b)
            sat = (mx - mn) / mx if mx else 0
            lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
            if sat < 0.22 and lum > 0.3:  # metal: recast along the forge's ramp
                c = ramp[0] if lum < 0.5 else ramp[1] if lum < 0.8 else ramp[2]
                if lum >= 0.8:
                    lit.append((x, y))
            else:  # wood, bamboo, cord: tinged with the forge's colour
                m = ramp[1]
                c = tuple(int(v + (t - v) * blend) for v, t in zip((r, g, b), m))
            px[x, y] = c + (a,)
    if glint:
        for x, y in (lit or [])[:2]:
            px[x, y] = glint + (255,)
    if halo:
        glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        gp = glow.load()
        src = img.load()
        for y in range(h):
            for x in range(w):
                if src[x, y][3]:
                    continue
                if any(0 <= x + dx < w and 0 <= y + dy < h and src[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    gp[x, y] = halo + (110,)
        glow.alpha_composite(img)
        img = glow
    return img


def forged_weapons():
    for name, rows in WEAPONS.items():
        base = rows_to_img(rows)
        for forge in FORGES:
            save(forge_weapon(base, forge), f"sprites/weapons/{name}_{forge}.png")


def portrait(skin, shade, hair, outfit, style, extras=()):
    """32x32 dialogue bust built from a few shared parts so the cast stays consistent."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # shoulders + neck
    d.ellipse([3, 23, 28, 44], fill=outfit)
    d.rectangle([13, 19, 18, 24], fill=shade)
    if style == "long":
        d.rectangle([7, 6, 10, 27], fill=hair)
        d.rectangle([21, 6, 24, 27], fill=hair)
    # head
    d.rounded_rectangle([9, 5, 22, 21], radius=4, fill=skin)
    d.line([(22, 9), (22, 18)], fill=shade)
    d.line([(12, 21), (19, 21)], fill=shade)
    d.rectangle([8, 12, 8, 15], fill=skin)
    d.rectangle([23, 12, 23, 15], fill=shade)
    # hair
    if style in ("short", "long", "bun"):
        d.rounded_rectangle([8, 3, 23, 9], radius=3, fill=hair)
        d.rectangle([8, 6, 9, 12], fill=hair)
        d.rectangle([22, 6, 23, 12], fill=hair)
        if style == "bun":
            d.ellipse([9, -1, 22, 6], fill=hair)
            d.ellipse([12, -2, 19, 3], fill=hair)
    elif style == "elder":
        d.rectangle([9, 4, 22, 6], fill=PAL["h"])
        d.rectangle([8, 6, 9, 11], fill=PAL["h"])
        d.rectangle([22, 6, 23, 11], fill=PAL["h"])
    # face
    for ex in (12, 18):
        d.rectangle([ex, 13, ex + 1, 14], fill=PAL["E"])
        d.point((ex, 13), fill=PAL["W"])
        d.line([(ex, 11), (ex + 1, 11)], fill=hair if style != "elder" else PAL["h"])
    d.line([(15, 18), (16, 18)], fill=PAL["r"])
    if "blush" in extras:
        d.point([(11, 16), (20, 16)], fill=PAL["M"])
    if "streak" in extras:  # grey streaks of an older woman
        d.line([(10, 4), (14, 1)], fill=PAL["h"])
        d.line([(17, 3), (21, 5)], fill=PAL["h"])
        d.point([(9, 8), (22, 8)], fill=PAL["h"])
    if "earrings" in extras:
        d.point([(8, 16), (23, 16)], fill=PAL["A"])
    if "kumbong" in extras:  # Sulu veil over the hair and shoulders
        d.rounded_rectangle([6, 2, 25, 10], radius=4, fill=PAL["T"])
        d.rectangle([6, 8, 8, 26], fill=PAL["T"])
        d.rectangle([23, 8, 25, 26], fill=PAL["t"])
        d.line([(9, 9), (22, 9)], fill=PAL["t"])
    if "beard" in extras:
        d.polygon([(11, 17), (20, 17), (19, 23), (15, 26), (12, 23)], fill=PAL["w"])
        d.line([(14, 18), (17, 18)], fill=PAL["h"])
    if "wrinkles" in extras:
        d.point([(11, 15), (20, 15), (13, 9), (18, 9)], fill=shade)
    if "mask" in extras:  # Haliya's golden mask
        d.rectangle([9, 9, 22, 17], fill=PAL["Y"])
        d.line([(9, 17), (22, 17)], fill=PAL["y"])
        d.rectangle([11, 12, 13, 13], fill=PAL["E"])
        d.rectangle([18, 12, 20, 13], fill=PAL["E"])
        d.point((15, 10), fill=PAL["W"])
    # headgear / accessories
    if "putong" in extras or "putong_faded" in extras:
        c1, c2 = (PAL["R"], PAL["r"]) if "putong" in extras else (PAL["M"], PAL["r"])
        d.rectangle([8, 7, 23, 9], fill=c1)
        d.polygon([(8, 7), (2, 11), (3, 14), (8, 10)], fill=c2)
    if "salakot" in extras:
        d.polygon([(1, 10), (15, 0), (16, 0), (30, 10)], fill=PAL["Q"])
        d.line([(1, 10), (30, 10)], fill=PAL["q"])
        d.line([(15, 1), (15, 9)], fill=PAL["y"])
    if "flower" in extras:
        d.ellipse([20, 3, 25, 8], fill=PAL["M"])
        d.point((22, 5), fill=PAL["Y"])
    if "beads" in extras:
        for i, x in enumerate(range(10, 23, 2)):
            d.point((x, 25 + (1 if 12 < x < 20 else 0)), fill=PAL["A"] if i % 2 else PAL["R"])
    if "vest" in extras:
        d.rectangle([10, 26, 21, 31], fill=PAL["Q"])
        d.line([(13, 26), (13, 31)], fill=PAL["W"])
        d.line([(18, 26), (18, 31)], fill=PAL["W"])
    if "leaf" in extras:
        d.polygon([(5, 27), (15, 24), (26, 27), (28, 31), (3, 31)], fill=PAL["G"])
        d.line([(15, 24), (15, 31)], fill=PAL["g"])
    if "tapis" in extras:
        for y in (28, 30):
            d.line([(5, y), (26, y)], fill=PAL["O"])
    if "feather" in extras:  # Lam-ang's rooster feather tucked in the putong
        d.line([(22, 4), (26, 0)], fill=PAL["Y"])
        d.point([(25, 0), (27, 1)], fill=PAL["R"])
    if "circlet" in extras:  # Urduja's gold circlet with a red stone
        d.line([(9, 7), (22, 7)], fill=PAL["A"])
        d.point((15, 6), fill=PAL["X"])
        d.point((16, 6), fill=PAL["Y"])
    if "cane" in extras:
        d.line([(27, 18), (27, 31)], fill=PAL["n"])
        d.line([(25, 18), (27, 18)], fill=PAL["n"])
    add_outline(img)
    return img


def bakunawa_portrait():
    """Dialogue portrait: the same head as the sprite, close up, jaws parted."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    T, t, R = PAL["T"], PAL["t"], PAL["R"]
    for (x, y, ln) in ((10, 6, 6), (6, 10, 6), (3, 16, 5), (2, 23, 4)):   # crest frill
        d.polygon([(x, y), (x - ln, y - 3), (x - 1, y + 4)], fill=R)
    d.polygon([(2, 31), (2, 16), (6, 8), (12, 4), (20, 4), (26, 8), (31, 11), (31, 15),
               (18, 16), (12, 22), (12, 31)], fill=T)                     # skull, snout, neck
    d.line([(9, 7), (22, 7)], fill=t)                                     # brow ridge
    d.polygon([(14, 19), (31, 17), (31, 24), (18, 25), (12, 27)], fill=t)  # lower jaw
    d.polygon([(16, 16), (31, 15), (31, 19), (16, 21)], fill=PAL["r"])     # mouth
    for x in (19, 23, 27, 30):
        d.point((x, 16), fill=PAL["W"])
    for x in (21, 25, 29):
        d.point((x, 19), fill=PAL["W"])
    d.polygon([(4, 24), (10, 22), (12, 31), (5, 31)], fill=PAL["Q"])     # throat plates
    for y in (25, 28):
        d.line([(5, y), (11, y)], fill=PAL["q"])
    d.ellipse([12, 8, 18, 13], fill=PAL["A"])                            # moon-gold eye
    d.line([(15, 8), (15, 13)], fill=PAL["E"])
    d.point((14, 9), fill=PAL["Y"])
    d.line([(10, 5), (3, 0)], fill=PAL["H"])                              # horns
    d.line([(14, 4), (9, 0)], fill=PAL["h"])
    d.line([(29, 11), (31, 8)], fill=PAL["Y"])                            # whiskers
    d.line([(18, 24), (23, 28), (28, 29)], fill=PAL["Y"])
    for (x, y) in ((6, 14), (9, 17), (21, 10), (25, 11), (4, 20)):
        d.point((x, y), fill=PAL["C"])
    add_outline(img)
    return img


# ---------------------------------------------------------------- story panels (320x180)
def bangka(d, x, y, hull=(30, 20, 18), trim=(140, 40, 34)):
    d.polygon([(x, y), (x + 34, y), (x + 29, y + 6), (x + 5, y + 6)], fill=hull)
    d.line([(x + 2, y), (x + 32, y)], fill=trim)
    d.line([(x + 8, y - 1), (x + 4, y - 6)], fill=hull)
    d.line([(x + 26, y - 1), (x + 30, y - 6)], fill=hull)
    d.line([(x - 2, y - 6), (x + 36, y - 6)], fill=hull)


def sea(img, y0, top, bottom, seed, glint=(200, 230, 230)):
    dither_gradient(img, top, bottom, y0, img.height)
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    for _ in range(70):
        x, y = rnd.randrange(img.width), rnd.randrange(y0 + 2, img.height)
        d.line([(x, y), (x + rnd.randrange(3, 9), y)], fill=glint)


def moon_path(img, x, y0, color):
    d = ImageDraw.Draw(img)
    for i, y in enumerate(range(y0, img.height, 3)):
        w = 4 + i // 2
        d.line([(x - w + (i % 3), y), (x + w - (i % 2), y)], fill=color)


def person(d, x, y, color, h=14):
    """Tiny villager silhouette."""
    d.ellipse([x - 2, y - h, x + 2, y - h + 4], fill=color)
    d.rectangle([x - 2, y - h + 4, x + 2, y - 3], fill=color)
    d.line([(x - 1, y - 3), (x - 2, y)], fill=color)
    d.line([(x + 1, y - 3), (x + 2, y)], fill=color)


def agung_big(img, cx, cy, r, cracked=True):
    d = ImageDraw.Draw(img)
    d.rectangle([cx - r - 12, cy - r - 16, cx - r - 8, cy + r + 30], fill=PAL["q"])
    d.rectangle([cx + r + 8, cy - r - 16, cx + r + 12, cy + r + 30], fill=PAL["q"])
    d.rectangle([cx - r - 16, cy - r - 18, cx + r + 16, cy - r - 14], fill=PAL["Q"])
    d.line([(cx, cy - r - 14), (cx, cy - r)], fill=PAL["n"])
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=PAL["y"])
    d.ellipse([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], fill=PAL["A"])
    d.ellipse([cx - r // 2, cy - r // 2, cx + r // 2, cy + r // 2], fill=PAL["y"])
    d.ellipse([cx - r // 4, cy - r // 4, cx + r // 4, cy + r // 4], fill=PAL["Y"])
    d.arc([cx - r + 5, cy - r + 5, cx + r - 5, cy + r - 5], 200, 260, fill=PAL["W"])
    if cracked:
        pts = [(cx + 2, cy - r), (cx - 3, cy - r // 2), (cx + 4, cy), (cx - 2, cy + r // 2), (cx + 3, cy + r)]
        d.line(pts, fill=PAL["K"], width=2)


def sprite_at(img, rows_img, x, y, s):
    img.alpha_composite(up(rows_img, s), (int(x), int(y)))




def story_legend():
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (44, 28, 18), (112, 76, 42), 0, 180)
    d = ImageDraw.Draw(img)
    ink, pale = (40, 24, 14), (236, 206, 150)
    # banig border
    for x in range(0, 320, 8):
        for y in (2, 172):
            d.polygon([(x + 4, y), (x + 8, y + 3), (x + 4, y + 6), (x, y + 3)], fill=(150, 104, 56))
    # the seven moons; six already swallowed (hollow)
    for i in range(7):
        cx, cy = 34 + i * 42, 46 + abs(i - 3) * 7
        if i == 6:
            glow_disc(img, cx, cy, 11, pale, ((6, 40), (3, 70)))
            d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=pale)
        else:
            d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], outline=(170, 124, 70), width=2)
    # serpent sweeping across the sky toward the last moon
    hx, hy = serpent_arc(img, 150, 230, 175, 3.55, 5.55, 9, ink, (150, 54, 30))
    d.polygon([(hx - 10, hy + 2), (hx + 16, hy - 10), (hx + 14, hy + 2), (hx + 2, hy + 10)], fill=ink)
    d.polygon([(hx + 4, hy + 2), (hx + 18, hy + 6), (hx + 2, hy + 12)], fill=ink)
    d.rectangle([hx + 2, hy - 4, hx + 3, hy - 3], fill=(230, 90, 50))
    # carved people below, arms raised
    for x in range(30, 300, 26):
        person(d, x, 168, ink, 16)
        d.line([(x - 2, 156), (x - 5, 150)], fill=ink)
        d.line([(x + 2, 156), (x + 5, 150)], fill=ink)
    return img














# ---------------------------------------------------------------- Maharlika scenes
def mayon(img, x, base, h, color, smoke=None):
    """Mayon: the near-perfect volcanic cone of Albay."""
    d = ImageDraw.Draw(img)
    for i in range(h):
        w = int((i / h) ** 1.35 * h * 1.5) + 1
        d.line([(x - w, base - h + i), (x + w, base - h + i)], fill=color)
    if smoke:
        for i in range(6):
            d.ellipse([x - 3 + i * 3, base - h - 6 - i * 4, x + 3 + i * 4, base - h - i * 4], fill=smoke)


def eclipse(img, cx, cy, r, bite):
    """A moon with the serpent's shadow across it (bite 0..1)."""
    glow_disc(img, cx, cy, r, (220, 90, 70), ((12, 26), (7, 44), (3, 80)))
    d = ImageDraw.Draw(img)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(214, 120, 96))
    for (ox, oy, cr) in ((-6, -4, 4), (5, 4, 3), (-2, 8, 2)):
        d.ellipse([cx + ox - cr, cy + oy - cr, cx + ox + cr, cy + oy + cr], fill=(184, 96, 80))
    off = int(2 * r * (1 - bite))
    d.ellipse([cx - r + off, cy - r - 2, cx + r + off, cy + r - 2], fill=(20, 8, 16))


def baybayin_banner(img, x, y, text, color=(230, 200, 120), size=7):
    b = baybayin_img(text, size, color, outline=(40, 20, 16))
    d = ImageDraw.Draw(img)
    d.rectangle([x - 2, y - 2, x + b.width + 1, y + b.height + 1], fill=(120, 30, 30))
    img.alpha_composite(b, (x, y))


def balangay_fleet(img, specs):
    for (x, y, s, f) in specs:
        img.alpha_composite(up(balangay(f), s), (int(x), int(y)))


def title_bg():
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (10, 10, 26), (64, 28, 44), 0, 132)
    stars(img, 110, 3, 100)
    eclipse(img, 236, 48, 24, 0.55)
    body = (40, 118, 118)
    serpent_arc(img, 236, 48, 36, 1.9, 5.3, 5, body, (196, 52, 44))
    mayon(img, 72, 132, 58, (30, 18, 34), smoke=(60, 40, 56))
    sea(img, 130, (40, 24, 44), (12, 10, 24), 5, glint=(200, 120, 110))
    moon_path(img, 236, 132, (220, 120, 100))
    balangay_fleet(img, [(160, 140, 1, 0), (30, 150, 2, 1), (244, 152, 2, 0)])
    return img


def dawn_bg():
    """Victory: dawn over the sea of Albay, the fleet sailing home past Mayon."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (40, 62, 110), (255, 178, 104), 0, 128)
    glow_disc(img, 220, 118, 18, (255, 220, 140), ((22, 30), (12, 50), (5, 90)))
    d = ImageDraw.Draw(img)
    d.ellipse([200, 98, 240, 138], fill=(255, 236, 170))
    d.ellipse([60, 22, 72, 34], fill=(240, 236, 220))  # the moon, whole, in the morning sky
    mayon(img, 90, 128, 60, (90, 80, 110), smoke=(220, 200, 200))
    sea(img, 126, (70, 130, 170), (30, 70, 110), 7, glint=(255, 220, 160))
    moon_path(img, 220, 128, (255, 214, 140))
    balangay_fleet(img, [(130, 128, 1, 0), (176, 136, 1, 1), (40, 142, 2, 0), (252, 146, 2, 1)])
    return img


def story_mactan():
    """April 27, 1521: Lapulapu's warriors hold the shallows of Mactan."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (90, 120, 160), (250, 190, 120), 0, 110)
    glow_disc(img, 60, 96, 14, (255, 220, 150), ((14, 30), (6, 60)))
    d = ImageDraw.Draw(img)
    d.ellipse([46, 82, 74, 110], fill=(255, 232, 170))
    sea(img, 104, (70, 120, 140), (40, 80, 100), 11, glint=(255, 230, 180))
    # three foreign ships turning away on the horizon
    for x, s in ((200, 1.0), (240, 0.8), (276, 0.7)):
        hull = (40, 30, 34)
        d.polygon([(x, 104), (x + 24 * s, 104), (x + 20 * s, 109), (x + 4 * s, 109)], fill=hull)
        for m in (0.3, 0.6):
            mx = x + 24 * s * m
            d.line([(mx, 104), (mx, 104 - 26 * s)], fill=hull)
            d.rectangle([mx - 6 * s, 104 - 24 * s, mx + 6 * s, 104 - 14 * s], fill=(200, 190, 170))
    # warriors in the shallows with kampilan and shields raised
    d.rectangle([0, 150, 320, 180], fill=(60, 90, 100))
    sil = (24, 20, 22)
    for i, x in enumerate(range(20, 300, 22)):
        h = 28 + (i * 7) % 6
        d.ellipse([x - 3, 150 - h, x + 3, 150 - h + 6], fill=sil)
        d.rectangle([x - 3, 150 - h + 6, x + 3, 156], fill=sil)
        d.line([(x + 3, 150 - h + 10), (x + 9, 150 - h - 6)], fill=(200, 210, 210), width=2)  # kampilan
        d.rectangle([x - 8, 150 - h + 8, x - 4, 150 - h + 20], fill=(90, 60, 40))           # kalasag shield
    return img


def story_maharlika():
    """Five centuries on: Tondo harbour, never conquered."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (8, 16, 32), (40, 50, 80), 0, 120)
    stars(img, 70, 13, 80)
    moon(img, 270, 30, 12)
    d = ImageDraw.Draw(img)
    # great houses with upswept roof ends, bronze lamps lit
    for i, x in enumerate((10, 70, 140, 212)):
        w = 50 + (i % 2) * 10
        base = 118
        d.rectangle([x, base - 30, x + w, base], fill=(40, 26, 24))
        d.polygon([(x - 10, base - 28), (x + w / 2, base - 64), (x + w + 10, base - 28)], fill=(70, 40, 30))
        d.line([(x - 10, base - 28), (x - 16, base - 36)], fill=(200, 150, 60), width=2)
        d.line([(x + w + 10, base - 28), (x + w + 16, base - 36)], fill=(200, 150, 60), width=2)
        for wx in range(x + 6, x + w - 4, 12):
            d.rectangle([wx, base - 22, wx + 5, base - 15], fill=(255, 196, 90))
    baybayin_banner(img, 24, 70, "ᜆᜓᜈ᜔ᜇᜓ")      # Tondo
    baybayin_banner(img, 152, 66, "ᜋᜑᜇ᜔ᜎᜒᜃ")    # Maharlika
    sea(img, 118, (20, 50, 70), (8, 22, 34), 14, glint=(255, 200, 120))
    balangay_fleet(img, [(20, 124, 2, 0), (90, 134, 2, 1), (170, 126, 2, 0), (240, 140, 3, 1)])
    return img


def story_haliya():
    """Haliya, masked goddess of moonlight, guards Bulan from the serpent."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (8, 14, 34), (30, 40, 80), 0, 140)
    stars(img, 80, 17, 120)
    moon(img, 160, 54, 34)
    sea(img, 136, (24, 40, 80), (10, 16, 36), 18, glint=(200, 210, 240))
    moon_path(img, 160, 138, (220, 220, 240))
    d = ImageDraw.Draw(img)
    # goddess silhouette, gold mask, spear raised
    gx = 160
    d.polygon([(gx - 14, 150), (gx - 6, 110), (gx + 6, 110), (gx + 14, 150)], fill=(230, 226, 240))
    d.ellipse([gx - 8, 94, gx + 8, 112], fill=(30, 22, 30))
    d.rectangle([gx - 7, 99, gx + 7, 106], fill=PAL["Y"])
    d.point([(gx - 3, 102), (gx + 3, 102)], fill=PAL["E"])
    d.line([(gx + 10, 150), (gx + 22, 76)], fill=(150, 120, 80), width=2)
    d.polygon([(gx + 21, 76), (gx + 25, 66), (gx + 25, 78)], fill=PAL["H"])
    # the serpent coiling below in the dark water
    serpent_arc(img, 100, 176, 40, 3.4, 5.9, 6, (24, 70, 76), (150, 40, 36))
    return img


def story_eclipse():
    """The moon begins to bleed; the creatures of the night come out."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (16, 6, 14), (80, 24, 32), 0, 140)
    stars(img, 40, 21, 90)
    eclipse(img, 92, 46, 20, 0.35)
    d = ImageDraw.Draw(img)
    d.polygon([(76, 44), (88, 38), (92, 46), (96, 38), (108, 44), (96, 48), (92, 54), (88, 48)], fill=(14, 6, 10))
    tree = (14, 8, 12)
    d.rectangle([236, 60, 262, 160], fill=tree)
    d.ellipse([196, 18, 316, 92], fill=tree)
    for x in range(232, 268, 4):
        d.line([(x, 80), (x + (x % 3) - 1, 150)], fill=(26, 12, 16))
    d.point([(244, 86), (252, 86)], fill=PAL["X"])
    d.line([(256, 92), (266, 90)], fill=PAL["w"])
    d.point((267, 90), fill=PAL["O"])
    d.polygon([(166, 150), (170, 118), (178, 112), (186, 114), (182, 120), (176, 122), (178, 150)], fill=tree)
    d.point((180, 116), fill=PAL["X"])
    for x in range(320):
        h = 18 + int(6 * math.sin(x * 0.2)) + (x * 7) % 5
        d.line([(x, 180 - h - 12), (x, 180)], fill=(26, 10, 14))
    for x in (24, 60, 112, 196, 290):
        d.polygon([(x - 8, 166), (x, 152), (x + 8, 166)], fill=(50, 26, 22))
        d.point([(x - 2, 160), (x + 2, 160)], fill=PAL["X"])
    nipa_hut(img, 120, 160, 26, (20, 8, 12), (90, 30, 20))
    return img


def story_call():
    """At the Tondo docks, Haliya calls four maharlika."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (10, 10, 28), (50, 26, 44), 0, 132)
    stars(img, 50, 71, 80)
    eclipse(img, 270, 34, 14, 0.4)
    sea(img, 128, (34, 24, 46), (12, 10, 24), 23, glint=(200, 120, 110))
    balangay_fleet(img, [(210, 112, 3, 0)])
    d = ImageDraw.Draw(img)
    d.rectangle([0, 146, 230, 180], fill=PAL["N"])
    for x in range(0, 230, 12):
        d.line([(x, 146), (x, 180)], fill=PAL["n"])
    glow_disc(img, 60, 112, 16, (255, 236, 170), ((26, 22), (14, 40), (6, 60)))
    sprite_at(img, rows_to_img(HALIYA), 36, 96, 3)
    for i, name in enumerate(FOUR):
        sprite_at(img, hero_frame(name, 0), 92 + i * 34, 102, 3)
    return img


def story_noise():
    """Ending I: the whole shore beats gongs and pots; the serpent lets the moon go."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (20, 10, 24), (80, 40, 60), 0, 110)
    stars(img, 50, 81, 80)
    moon(img, 230, 46, 22)
    sea(img, 108, (100, 30, 40), (30, 16, 30), 82, glint=(220, 140, 130))
    body = (34, 104, 104)
    hx, hy = serpent_arc(img, 220, 150, 40, 3.3, 4.9, 7, body, (190, 50, 40))
    d = ImageDraw.Draw(img)
    d.polygon([(hx - 6, hy - 4), (hx + 16, hy - 14), (hx + 12, hy + 2)], fill=body)
    d.rectangle([0, 146, 320, 180], fill=(52, 46, 48))
    agung_big(img, 70, 120, 16, cracked=False)
    sil = (20, 16, 18)
    for x, kind in ((30, "pot"), (104, "gong"), (124, "pot"), (150, "gong"), (176, "pot"), (14, "gong")):
        person(d, x, 170, sil, 18)
        d.line([(x + 2, 158), (x + 8, 150)], fill=sil, width=2)
        if kind == "pot":
            d.ellipse([x + 6, 148, x + 14, 156], fill=(90, 60, 40))
        else:
            d.ellipse([x + 6, 146, x + 16, 156], fill=PAL["y"])
    for i in range(6):  # sound rings
        r = 8 + i * 9
        d.arc([70 - r, 120 - r, 70 + r, 120 + r], -60, 30, fill=(255, 220, 160))
    return img


def story_dawn():
    """Ending II: dawn; the fleet sails home past Mayon."""
    img = dawn_bg()
    d = ImageDraw.Draw(img)
    d.polygon([(0, 166), (190, 160), (200, 180), (0, 180)], fill=(196, 168, 112))
    sprite_at(img, rows_to_img(HALIYA), 30, 136, 2)
    for i, name in enumerate(FOUR):
        sprite_at(img, hero_frame(name, 0), 70 + i * 24, 138, 2)
    return img
# ---------------------------------------------------------------- campaign expansion: heroes, weapons, creatures, bosses
# The prologue, the ending and the brand sheet show the four Haliya called; later heroes join in the campaign.
FOUR = list(HEROES)
# Banog: bagani (warrior) of Mindanao in a red tubaw headcloth and an embroidered jacket.
HEROES["banog"] = {
    "body": [
        "................",
        "....RRRRRRR.....",
        "...RRYRRYRRR....",
        "...RDDDDDDDRr...",
        "....DFFFFFFD..r.",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FfffFF.....",
        "......FFFF......",
        "...kkRkYkRkk....",
        "..kkYkRkRkYkk...",
        "..FkkRkYkRkkF...",
        "...kYkkkkkYk....",
        "....RRRRRRR.....",
    ],
    "legs": ["....kk....kk....", ".....kk..kk....."],
}
# Alon: lantakero (cannoneer) of Sulu, a bright pis syabit headcloth and a teal sash.
HEROES["alon"] = {
    "body": [
        "................",
        ".....OOOOO......",
        "....OYOYOYO.....",
        "...OOOOOOOOO....",
        "....DFFFFFFD....",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FFffFF.....",
        "......FFFF......",
        "...wwwwTwwww....",
        "..wwwwTTTwwww...",
        "..FwwTTwTTwwF...",
        "...wwwwwwwww....",
        "....bbbbbbb.....",
    ],
    "legs": ["....bb....bb....", ".....bb..bb....."],
}

WEAPONS.update({
    # sibat: spear with a leaf-shaped iron head
    "sibat": [
        "", "", "", "", "", "",
        "............SS..",
        "nnNNNNNNNNNNSWWS",
        "............SS..",
    ],
    # lantaka: small bronze swivel cannon
    "lantaka": [
        "", "", "", "",
        "...y.....y......",
        "..yAAyyyyAAyyyy.",
        ".nyAAAAAAAAAAAAk",
        ".nyAAAAAAAAAAAAk",
        "..yAAyyyyAAyyyy.",
        "...nn...........",
    ],
    # kris: the wavy-bladed dagger
    "kris": [
        "", "", "", "", "",
        "........SS......",
        ".nNyy.SSWSS.SS..",
        ".nNyySS...SSWWS.",
        "....y.......SS..",
    ],
    # itak: the broad farm bolo
    "itak": [
        "", "", "", "", "",
        ".........SSSS...",
        ".nnNNySSSWWWWS..",
        ".nnNNySSSSSSSSS.",
        "......SSSSSSS...",
    ],
    # tirador: a forked-stick slingshot
    "tirador": [
        "", "", "",
        ".........N..N...",
        ".........N..N...",
        ".........NwwN...",
        "..........NN....",
        ".........NN.....",
        "........NN......",
        ".......NN.......",
    ],
})

PROJECTILES.update({
    "shot_ball": [
        "",
        "..kkk...",
        ".kSssk..",
        ".ksssk..",
        ".kssKk..",
        "..kkk...",
    ],
    "shot_pebble": [
        "", "",
        "...ss...",
        "..sSss..",
        "...ss...",
    ],
    "shot_fire": [
        "...O....",
        "..OYO...",
        ".OYVYO..",
        ".OYWYO..",
        "..OYO...",
        "...O....",
    ],
    "shot_bug": [
        "",
        ".C...C..",
        "..kgk...",
        ".kGGGk..",
        "..kgk...",
        ".C...C..",
    ],
    "shot_star": [
        "...Y....",
        "...Y....",
        "YYYWYYY.",
        "..YWY...",
        ".Y...Y..",
    ],
})

SIGBIN = [
    "", "",
    "...........sS...",
    "..........sSs...",
    ".........sSs....",
    "...ssssssSss....",
    "..sSSSSSSSSXs...",
    ".sSSSSSSSSSSsW..",
    "ss.sSSSSSSSSs...",
    "s..sSSSSSSSs....",
    "...ss.ss.ss.s...",
    "...s..s..s..s...",
]
SIGBIN_B = SIGBIN[:10] + ["...s.ss.s.ss....", "..s..s..s..s...."]
SANTELMO = [
    "", "",
    "......O.........",
    ".....OYO...O....",
    "....OYYYO.OYO...",
    "...OYYVYYOYYO...",
    "...OYVVVYYYO....",
    "..OYYVWVYYYO....",
    "..OYYEVVEYYO....",
    "..OOYYVVYYOO....",
    "...OOYYYYOO.....",
    "....OOOOOO......",
    ".....O..O.......",
]
TIYANAK = [
    "", "", "", "",
    "......DDD.......",
    ".....DFFFD......",
    "....FXFFFXF.....",
    "....FFWFWFF.....",
    ".....FFrFF......",
    "....wwFFFww.....",
    "...F.wwwww.F....",
    "...F.wwwww.F....",
    "....FF...FF.....",
]
ENEMIES.update({
    "sigbin": [SIGBIN, SIGBIN_B],
    "santelmo": [SANTELMO, shift_up(SANTELMO, 1)],
    "tiyanak": [TIYANAK, shift_up(TIYANAK, 1)],
})


def boss_aswang(f):
    """Aswang. Frames 0-1: a hunched villager in a black cloak whose long tongue gives her away.
    Frames 2-3: the beast form, a great black hound with a bristling back."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    D, k, X = PAL["D"], PAL["k"], PAL["X"]
    if f < 2:
        b = f
        d.polygon([(9, 31), (11, 14), (16, 9), (22, 12), (25, 31)], fill=D)        # cloak
        d.polygon([(12, 10), (20, 9), (24, 18), (21, 28), (14, 20)], fill=(52, 40, 48))  # hair
        d.ellipse([13, 8 + b, 21, 16 + b], fill=PAL["f"])                        # face
        d.rectangle([14, 11 + b, 15, 12 + b], fill=X)
        d.rectangle([18, 11 + b, 19, 12 + b], fill=X)
        d.line([(17, 15 + b), (19, 22 + b), (18, 26)], fill=PAL["M"], width=1)   # the long tongue
        d.line([(10, 20), (6, 24 - b), (5, 27 - b)], fill=PAL["f"])               # clawed hands
        d.line([(24, 20), (28, 23 + b), (29, 26 + b)], fill=PAL["f"])
        for x in (5, 29):
            d.point((x, 28), fill=PAL["W"])
    else:
        b = f - 2
        d.ellipse([4, 12, 26, 26], fill=D)                                       # body
        for x in range(6, 24, 3):                                                  # bristles
            d.polygon([(x, 13), (x + 1, 8 - b), (x + 3, 13)], fill=D)
        d.ellipse([20, 9, 31, 20], fill=D)                                       # head
        d.polygon([(27, 15), (31, 17), (27, 19)], fill=k)                          # snout
        d.point([(26, 13), (27, 13)], fill=X)
        d.line([(28, 19), (29, 23)], fill=PAL["M"])                                 # tongue
        d.point([(28, 18), (30, 18)], fill=PAL["W"])                                # fangs
        for x in (6, 11, 18, 23):                                                  # legs
            d.rectangle([x, 24, x + 2, 30 - (b if x in (6, 18) else 1 - b)], fill=D)
        d.polygon([(4, 16), (0, 12 + b * 2), (3, 18)], fill=D)                     # tail
    add_outline(img)
    return img


def boss_mambabarang(f):
    """Mambabarang, the insect-sorcerer of Siquijor: hooded, green-eyed, a bamboo tube of beetles."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    hover = (0, 1, 0)[f]
    robe, dark = (46, 58, 44), (26, 34, 28)
    d.polygon([(8, 30), (12, 12 + hover), (20, 12 + hover), (25, 30)], fill=robe)   # robe
    d.polygon([(10, 14 + hover), (16, 3 + hover), (22, 14 + hover)], fill=dark)     # hood
    d.ellipse([12, 8 + hover, 20, 16 + hover], fill=(16, 18, 18))
    d.point([(14, 12 + hover), (18, 12 + hover)], fill=PAL["C"])                    # glowing eyes
    d.rectangle([22, 13 + hover, 25, 27 + hover], fill=PAL["Q"])                    # bamboo tube
    for y in (17, 22):
        d.line([(22, y + hover), (25, y + hover)], fill=PAL["q"])
    d.line([(8, 22), (12, 18 + hover)], fill=PAL["f"])                               # outstretched hand
    for i, (x, y) in enumerate(((4, 8), (27, 6), (6, 16), (28, 30), (2, 24))):       # buzzing beetles
        bx, by = x + (f + i) % 2, y - (f + i) % 2
        d.point([(bx, by), (bx + 1, by)], fill=PAL["G"] if i % 2 else PAL["g"])
    for x in range(10, 24, 3):                                                       # charm beads
        d.point((x, 27), fill=PAL["A"])
    if f == 2:  # casting: the tube glows
        d.ellipse([20, 9, 27, 15], fill=PAL["C"])
    add_outline(img)
    return img


def boss_bungisngis(f):
    """Bungisngis, the one-eyed giant who never stops laughing; frame 2 raises the club."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    skin, shade = (150, 120, 76), (106, 84, 52)
    b = (0, 1, 0)[f]
    d.ellipse([6, 12 + b, 26, 30], fill=skin)                     # belly
    d.ellipse([9, 2 + b, 23, 16 + b], fill=skin)                   # head
    d.ellipse([13, 5 + b, 19, 11 + b], fill=PAL["W"])             # the one eye
    d.ellipse([15, 7 + b, 17, 9 + b], fill=PAL["X"] if f == 2 else PAL["E"])
    d.polygon([(11, 12 + b), (21, 12 + b), (19, 15 + b), (13, 15 + b)], fill=PAL["r"])  # grin
    for x in (13, 15, 17, 19):
        d.point((x, 12 + b), fill=PAL["W"])
    d.polygon([(10, 13 + b), (8, 9 + b), (11, 12 + b)], fill=PAL["H"])   # tusks
    d.polygon([(22, 13 + b), (24, 9 + b), (21, 12 + b)], fill=PAL["H"])
    d.rectangle([9, 24, 23, 28], fill=PAL["r"])                  # bahag
    d.rectangle([8, 28, 12, 31], fill=shade)                     # legs
    d.rectangle([20, 28, 24, 31], fill=shade)
    if f == 2:                                                   # club raised overhead
        d.line([(26, 18), (28, 2)], fill=PAL["n"], width=3)
        d.ellipse([25, 0, 31, 6], fill=PAL["N"])
    else:                                                        # club resting
        d.line([(26, 16), (30, 30)], fill=PAL["n"], width=3)
        d.ellipse([27, 26, 31, 31], fill=PAL["N"])
    d.line([(6, 16 + b), (3, 24)], fill=shade, width=2)          # arm
    add_outline(img)
    return img


def boss_oryol(f):
    """Oryol of the Ibalong epic: a woman above, a coiled serpent below, gold at her throat."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    scale, dark, belly = (70, 120, 70), (40, 80, 48), PAL["Q"]
    sway = (0, 1, -1)[f]
    # two stacked coils of serpent body, banded with scales, and a tail curling out to the side
    d.ellipse([1, 23, 23, 31], fill=scale)
    d.ellipse([9, 18, 30, 27], fill=scale)
    for x in range(4, 22, 3):
        d.line([(x, 24), (x + 1, 30)], fill=dark)
    for x in range(12, 29, 3):
        d.line([(x, 19), (x + 1, 26)], fill=dark)
    d.arc([1, 23, 23, 31], 20, 160, fill=belly)
    d.arc([9, 18, 30, 27], 20, 160, fill=belly)
    d.line([(29, 22), (31, 17 + sway), (29, 14 + sway), (27, 15 + sway)], fill=scale, width=2)
    d.polygon([(12, 22), (13, 12), (19, 12), (20, 21)], fill=scale)  # waist rising from the coils
    for y in (15, 18):
        d.line([(13, y), (19, y)], fill=dark)
    d.rectangle([12, 11, 20, 16], fill=PAL["F"])                  # shoulders
    d.ellipse([12 + sway, 3, 20 + sway, 12], fill=PAL["F"])        # head
    d.polygon([(11 + sway, 4), (21 + sway, 4), (23 + sway, 18), (9 + sway, 18)], fill=PAL["D"])  # long hair
    d.ellipse([13 + sway, 4, 19 + sway, 11], fill=PAL["F"])
    d.point([(14 + sway, 7), (17 + sway, 7)], fill=PAL["E"])
    d.line([(15 + sway, 9), (16 + sway, 9)], fill=PAL["r"])
    d.line([(12, 13), (20, 13)], fill=PAL["A"])                  # gold collar
    d.point([(14, 14), (16, 14), (18, 14)], fill=PAL["Y"])
    if f == 2:  # singing: arms raised, notes rising
        d.line([(12, 14), (7, 6)], fill=PAL["F"])
        d.line([(20, 14), (25, 6)], fill=PAL["F"])
        d.point([(5, 3), (27, 2), (26, 4)], fill=PAL["C"])
    else:
        d.line([(12, 14), (9, 20)], fill=PAL["F"])
        d.line([(20, 14), (23, 20)], fill=PAL["F"])
    add_outline(img)
    return img


def boss_berberoka(f):
    """Berberoka, the water ogre of Apayao: a squat mossy hulk with a mouth that drinks whole streams.
    0, 1: crouched, dripping; 2: drinking, the mouth wide and the water pouring in; 3: swollen with water
    (or with whoever it has swallowed)."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # murky river-blue, not leaf green: it must stand out on grass and terrace walls
    hide, dark, belly, moss = (64, 96, 118), (30, 48, 66), (150, 168, 160), (98, 140, 70)
    bob = (0, 1, 0, 0)[f]
    swell = 3 if f == 3 else 0
    # a heavy body on short legs, a paler belly, moss down the back
    d.rectangle([8, 27, 12, 31], fill=dark)
    d.rectangle([20, 27, 24, 31], fill=dark)
    d.ellipse([4 - swell, 11 + bob - swell, 28 + swell, 30 + bob], fill=hide)
    d.ellipse([9 - swell, 17 + bob - swell // 2, 23 + swell, 29 + bob], fill=belly)
    for x in range(6, 27, 4):
        d.point([(x, 12 + bob + (x % 3)), (x + 1, 13 + bob + (x % 3))], fill=moss)
    # long arms hanging to the ground, webbed hands
    d.line([(6, 18 + bob), (2, 27)], fill=hide, width=2)
    d.line([(26, 18 + bob), (30, 27)], fill=hide, width=2)
    d.point([(1, 28), (3, 28), (29, 28), (31, 28)], fill=dark)
    # the head: low, wide, small eyes above a mouth that is most of the face
    d.ellipse([8, 4 + bob, 24, 17 + bob], fill=hide)
    d.point([(12, 8 + bob), (20, 8 + bob)], fill=PAL["Y"])
    if f == 2:  # drinking: the jaw drops and the stream pours in
        d.ellipse([10, 10 + bob, 22, 20 + bob], fill=PAL["r"])
        for x in (13, 16, 19):
            d.point((x, 11 + bob), fill=PAL["W"])
        for i, (x, y) in enumerate(((3, 6), (6, 3), (28, 5), (25, 2), (16, 1))):
            d.line([(x, y), (16 + (x - 16) // 3, 12 + bob)], fill=PAL["C"] if i % 2 else PAL["T"])
    else:
        d.line([(11, 13 + bob), (21, 13 + bob)], fill=PAL["r"])                       # a wide, shut mouth
        d.point([(12, 12 + bob), (16, 12 + bob), (20, 12 + bob)], fill=PAL["W"])     # tusks over the lip
        drip = 20 + bob + (f * 3) % 5
        d.point([(7, drip), (25, drip + 2), (15, 30)], fill=PAL["C"])                 # water running off it
    if f == 3:  # swollen: the belly stretched tight, a shape moving inside
        d.arc([10, 18, 22, 28], 200, 340, fill=PAL["V"])
        d.point([(15, 22), (16, 23), (17, 22)], fill=dark)
    add_outline(img)
    return img


def boss_hukluban(f):
    """Hukluban, last and oldest of Sitan's servants: a stooped crone in a grey hood, white hair to her
    knees. Frames 0 and 1 sway; 2 raises the hand that kills (red), 3 the same hand raised to mend (green)."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    robe, fold, hair = (70, 62, 82), (46, 40, 58), (226, 222, 210)
    sway = (0, 1, 0, 0)[f]
    d.polygon([(8, 31), (24, 31), (21, 14), (11, 14)], fill=robe)              # the robe, wide at the hem
    for x in (12, 16, 20):
        d.line([(x, 17), (x - 1 + (x - 16) // 4, 30)], fill=fold)
    d.polygon([(10 + sway, 16), (13 + sway, 6), (19 + sway, 6), (22 + sway, 16)], fill=hair)  # hair, falling long
    d.line([(11 + sway, 16), (9, 28)], fill=hair)
    d.line([(21 + sway, 16), (23, 28)], fill=hair)
    d.ellipse([11 + sway, 2, 21 + sway, 12], fill=robe)                        # the hood
    d.ellipse([13 + sway, 5, 19 + sway, 12], fill=(196, 160, 132))             # an old face
    d.point([(14 + sway, 8), (17 + sway, 8)], fill=(150, 220, 200))            # pale eyes
    d.line([(14 + sway, 10), (17 + sway, 10)], fill=(120, 90, 80))
    d.point([(13 + sway, 9), (18 + sway, 9)], fill=(150, 116, 96))             # wrinkles
    d.line([(10, 18), (7, 24)], fill=robe, width=2)                            # the left arm, a gnarled staff
    d.line([(6, 14), (5, 31)], fill=PAL["n"], width=1)
    if f in (2, 3):  # the hand raised high, glowing
        glow = PAL["X"] if f == 2 else (140, 255, 160)
        d.line([(22, 17), (27, 7)], fill=robe, width=2)
        d.ellipse([25, 3, 30, 8], fill=(196, 160, 132))
        for dx, dy in ((-3, 0), (3, 0), (0, -3), (0, 3), (-2, -2), (2, -2)):
            d.point((27 + dx, 5 + dy), fill=glow)
    else:
        d.line([(22, 18), (24, 25)], fill=robe, width=2)
        d.point((24, 26), fill=(196, 160, 132))
    add_outline(img)
    return img


BOSS_ART = {"aswang": (boss_aswang, 4), "mambabarang": (boss_mambabarang, 3), "bungisngis": (boss_bungisngis, 3), "oryol": (boss_oryol, 3), "berberoka": (boss_berberoka, 4), "hukluban": (boss_hukluban, 4)}


def fx_bolt():
    """A lightning bolt, 8x32, for Kidlat's ultimate."""
    img = Image.new("RGBA", (8, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pts = [(4, 0), (2, 8), (5, 12), (2, 20), (5, 24), (3, 31)]
    d.line(pts, fill=PAL["Y"], width=3)
    d.line(pts, fill=PAL["W"], width=1)
    return img


def fx_boom(f):
    """Explosion for the lantaka and Alon's ultimate."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = (9, 14)[f]
    d.ellipse([16 - r, 16 - r, 16 + r, 16 + r], fill=PAL["O"])
    d.ellipse([16 - r + 4, 16 - r + 4, 16 + r - 4, 16 + r - 4], fill=PAL["Y"] if f == 0 else PAL["A"])
    if f == 1:
        d.ellipse([12, 12, 20, 20], fill=(0, 0, 0, 0))
    return img


UI_ICONS.update({
    # a padlock for locked levels, heroes and weapons
    "lock": (8, [
        "..sss...",
        ".s...s..",
        ".s...s..",
        "yyyyyyy.",
        "yAAkAAy.",
        "yAAkAAy.",
        "yyyyyyy.",
    ]),
})
BTN_ULT = [  # kris and moon: the ultimate
    "",
    "......YYY.......",
    ".....Y...Y......",
    "....Y.....W.....",
    "....Y....W......",
    "....Y...W.......",
    ".....Y.W........",
    "......W.........",
    ".....W.YYY......",
    "....y...........",
    "...y............",
]

# ---------------------------------------------------------------- more of the crew, more weapons, chapter panels
# Dalisay: kulintangan (gong-chime player) of Maguindanao, in a malong with gold hairpins.
HEROES["dalisay"] = {
    "body": [
        "................",
        "......DDDD......",
        ".....DDDDDD.....",
        "....DDYDDYDD....",
        "....DFFFFFFD....",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FFMMFF.....",
        "......FFFF......",
        "...MMMYMMMMM....",
        "..MMMMYYYMMMM...",
        "..FMMbbbbbMMF...",
        "...bbYbbbYbb....",
        "...bbbbbbbbb....",
    ],
    "legs": ["....FF....FF....", ".....FF..FF....."],
}
# Hiraya: trader of Ma-i (old Mindoro), green headband and a sash of pearls.
HEROES["hiraya"] = {
    "body": [
        "................",
        ".....DDDDDD.....",
        "....DDDDDDDD....",
        "...GGGGGGGGG....",
        "...DDFFFFFFD.G..",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FfffFF.....",
        "......FFFF......",
        "...QQQwQQQQ.....",
        "..QQqQwwQqQQ....",
        "..FQQHHHHQQF....",
        "...qQQQQQQq.....",
        "....NNNNNNN.....",
    ],
    "legs": ["....NN....NN....", ".....NN..NN....."],
}

WEAPONS.update({
    # agung: a bossed gong held out on its cord
    "agung": [
        "", "", "",
        "..........yyy...",
        ".........yAAAy..",
        ".nnnnnNyAAYAAy..",
        ".........yAAAy..",
        "..........yyy...",
    ],
    # bagakay: sharpened bamboo throwing darts
    "bagakay": [
        "", "", "", "", "",
        ".qQQQQQQQQQQQSW.",
        "..qQQQQQQQQQQS..",
    ],
    # panabas: the great chopping blade of the south
    "panabas": [
        "", "", "", "",
        "..........SSSS..",
        ".........SSWWWS.",
        ".nnNNNNNSSSSSSS.",
        ".........SSSSS..",
    ],
    # balaraw: a short double-edged dagger, thrown in pairs
    "balaraw": [
        "", "", "", "", "", "",
        "...yy...........",
        "..nnyySSSSWS....",
        "...yy...........",
    ],
})
PROJECTILES.update({
    "shot_bagakay": ["", "", "", "QQQQQqSW", ""],
    "shot_knife": ["", "", "", ".ySSSW..", ""],
})


def panel_punso():
    """Chapter 1: rice fields under a reddening moon; someone waits by the hut."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (14, 8, 20), (70, 24, 36), 0, 120)
    stars(img, 40, 31, 80)
    moon(img, 250, 40, 18, color=(232, 150, 120), shade=(196, 110, 92))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 112, 320, 180], fill=(22, 34, 24))
    for y in range(118, 180, 6):  # rows of rice
        for x in range((y // 6) % 2 * 4, 320, 8):
            d.line([(x, y), (x + 2, y - 4)], fill=(40, 70, 40))
    for x, w in ((40, 26), (92, 18), (210, 22), (282, 30)):  # punso mounds
        d.ellipse([x - w // 2, 128, x + w // 2, 146], fill=(70, 44, 30))
        d.ellipse([x - w // 4, 124, x + w // 4, 134], fill=(84, 54, 36))
    nipa_hut(img, 150, 140, 30, (18, 12, 14), (230, 170, 80))
    d.polygon([(196, 140), (198, 120), (204, 114), (210, 118), (208, 140)], fill=(10, 6, 10))   # a hunched figure
    d.point([(203, 118), (206, 118)], fill=PAL["X"])
    d.line([(205, 121), (207, 128)], fill=PAL["M"])
    return img


def panel_siquijor():
    """Chapter 2: the healer's hut on Siquijor, and beetles rising from the hills."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (10, 16, 18), (40, 30, 40), 0, 130)
    stars(img, 30, 41, 70)
    moon(img, 60, 36, 14, color=(220, 140, 120), shade=(180, 100, 90))
    d = ImageDraw.Draw(img)
    for i, (x, h) in enumerate(((0, 70), (90, 90), (190, 80), (280, 96))):
        d.ellipse([x - 80, 180 - h, x + 120, 180 + h], fill=(18 + i * 3, 40 + i * 4, 30))
    nipa_hut(img, 120, 150, 34, (12, 18, 14), (250, 200, 110))
    rnd = random.Random(42)
    for i in range(70):  # the swarm, spiraling up
        a = i * 0.45
        r = 8 + i * 1.3
        x, y = 240 + math.cos(a) * r * 0.6, 120 - i * 1.2 + math.sin(a) * 6
        d.point((x, y), fill=PAL["G"] if rnd.random() < 0.5 else PAL["g"])
    for x in (226, 236, 246):  # bamboo tubes
        d.rectangle([x, 136, x + 5, 158], fill=PAL["Q"])
        d.line([(x, 146), (x + 5, 146)], fill=PAL["q"])
    return img


def panel_banahaw():
    """Chapter 3: wandering fires on Mount Banahaw, and one huge eye above the ridge."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (16, 12, 26), (60, 34, 40), 0, 150)
    stars(img, 35, 51, 90)
    d = ImageDraw.Draw(img)
    d.ellipse([170, 40, 290, 160], fill=(38, 28, 30))                     # the giant behind the ridge
    d.ellipse([214, 70, 246, 96], fill=(236, 226, 200))
    d.ellipse([224, 76, 236, 90], fill=PAL["X"])
    d.polygon([(206, 108), (254, 108), (246, 118), (214, 118)], fill=(110, 30, 34))   # grin
    d.polygon([(0, 180), (0, 120), (70, 70), (140, 104), (200, 96), (260, 118), (320, 100), (320, 180)], fill=(22, 26, 24))
    for (x, y) in ((40, 120), (96, 134), (150, 116), (282, 136), (190, 140)):  # santelmo
        glow_disc(img, x, y, 3, (255, 170, 60))
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=PAL["Y"])
    return img


def panel_ibalong():
    """Chapter 4: under the balete trees of Ibalong, Oryol sings."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (8, 18, 22), (30, 44, 40), 0, 140)
    stars(img, 30, 61, 60)
    moon(img, 160, 30, 12)
    d = ImageDraw.Draw(img)
    for x in (30, 280):  # balete trees with hanging roots
        d.rectangle([x - 14, 50, x + 14, 180], fill=(16, 22, 18))
        d.ellipse([x - 60, 0, x + 60, 80], fill=(14, 26, 18))
        for rx in range(x - 30, x + 30, 5):
            d.line([(rx, 60), (rx + 1, 150)], fill=(24, 34, 26))
    d.rectangle([0, 150, 320, 180], fill=(16, 26, 20))
    d.ellipse([110, 130, 210, 166], fill=(50, 96, 56))                     # Oryol's coils
    d.ellipse([130, 138, 190, 158], fill=(36, 72, 42))
    d.polygon([(150, 140), (154, 100), (166, 100), (170, 140)], fill=(50, 96, 56))
    d.ellipse([152, 86, 168, 104], fill=PAL["F"])
    d.polygon([(150, 88), (170, 88), (174, 118), (146, 118)], fill=PAL["D"])
    d.ellipse([154, 88, 166, 102], fill=PAL["F"])
    for i, (x, y) in enumerate(((128, 80), (196, 72), (112, 60), (214, 50), (140, 40))):  # her song
        d.ellipse([x, y, x + 4, y + 3], fill=PAL["C"])
        d.line([(x + 4, y + 1), (x + 4, y - 7)], fill=PAL["C"])
    return img


CHAPTER_PANELS = {"c1": panel_punso, "c2": panel_siquijor, "c3": panel_banahaw, "c4": panel_ibalong}

# Anting-anting (charms) sold at the tindahan, 16x16 icons.
CHARMS = {
    # bawang: a garlic bulb, against the aswang and their kin
    "bawang": [
        "", "",
        ".......g........",
        ".......g........",
        "......WWW.......",
        ".....WWHWW......",
        "....WWHWWHW.....",
        "....WHWWHWW.....",
        "....WWHWWHW.....",
        ".....WWHWW......",
        "......hhh.......",
    ],
    # asin: a pouch of salt
    "asin": [
        "", "",
        "......NNN.......",
        ".......n........",
        ".....NNNNN......",
        "....NNWWWNN.....",
        "....NWWWWWN.....",
        "....NWWWWWN.....",
        "....NNWWWNN.....",
        ".....NNNNN......",
    ],
    # mutya: a lucky pearl
    "mutya": [
        "", "", "",
        "......yyy.......",
        ".....yWWHy......",
        "....yWWHHHy.....",
        "....yWHHHHy.....",
        "....yHHHHhy.....",
        ".....yHhhy......",
        "......yyy.......",
    ],
    # agimat ng kidlat: a lightning amulet
    "agimat_kidlat": [
        "", "",
        "......yyyy......",
        ".....y.YY.y.....",
        ".....yYY..y.....",
        ".....y.YY.y.....",
        ".....y..YYy.....",
        ".....y.YY.y.....",
        "......yyyy......",
    ],
    # buntot pagi: a stingray-tail charm
    "buntot_pagi": [
        "", "", "",
        "...sSSs.........",
        "..sSSSSs........",
        "...sSSSs........",
        ".....sSss.......",
        ".......sSs......",
        ".........sSs....",
        "...........ss...",
    ],
}

# ---------------------------------------------------------------- menus: mode emblems, icons, backgrounds (docs/DESIGN.md)
def emblem_campaign():
    """A sea chart with five islands joined by a dotted route."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([2, 5, 29, 27], fill=PAL["w"])
    d.rectangle([2, 5, 29, 6], fill=PAL["h"])
    d.rectangle([2, 26, 29, 27], fill=PAL["h"])
    d.line([(2, 5), (2, 27)], fill=PAL["N"])
    d.line([(29, 5), (29, 27)], fill=PAL["N"])
    pts = [(6, 22), (11, 15), (16, 20), (21, 12), (25, 17)]
    for a, b in zip(pts, pts[1:]):
        for i in range(0, 8, 2):
            t = i / 8
            d.point((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), fill=PAL["r"])
    for i, (x, y) in enumerate(pts):
        d.ellipse([x - 2, y - 2, x + 2, y + 1], fill=PAL["G"] if i < 4 else PAL["R"])
    add_outline(img)
    return img


def emblem_voyage():
    """The balangay under sail."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.line([(16, 3), (16, 22)], fill=PAL["n"])
    d.polygon([(16, 4), (27, 8), (27, 19), (16, 20)], fill=PAL["w"])
    d.rectangle([17, 11, 26, 13], fill=PAL["R"])
    d.polygon([(3, 21), (29, 21), (25, 27), (7, 27)], fill=PAL["N"])
    d.line([(4, 22), (28, 22)], fill=PAL["y"])
    d.line([(2, 19), (5, 22)], fill=PAL["N"])
    d.line([(30, 19), (27, 22)], fill=PAL["N"])
    for x in range(4, 29, 5):
        d.line([(x, 29), (x + 2, 29)], fill=PAL["C"])
    add_outline(img)
    return img


def emblem_endless():
    """The watch: a lantern burning through the night."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.line([(16, 1), (16, 5)], fill=PAL["y"])
    d.polygon([(10, 6), (22, 6), (20, 9), (12, 9)], fill=PAL["y"])
    d.rectangle([11, 9, 21, 24], fill=PAL["A"])
    d.ellipse([13, 12, 19, 22], fill=PAL["Y"])
    d.ellipse([15, 15, 17, 20], fill=PAL["W"])
    for x in (11, 21):
        d.line([(x, 9), (x, 24)], fill=PAL["y"])
    d.polygon([(10, 24), (22, 24), (20, 28), (12, 28)], fill=PAL["y"])
    add_outline(img)
    return img


def emblem_bossrush():
    """The serpent's eye, slit and burning."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(2, 16), (10, 8), (22, 8), (30, 16), (22, 24), (10, 24)], fill=PAL["T"])
    d.ellipse([9, 9, 23, 23], fill=PAL["A"])
    d.ellipse([11, 11, 21, 21], fill=PAL["X"])
    d.rectangle([15, 10, 17, 22], fill=PAL["E"])
    for x, y in ((4, 9), (8, 5), (24, 5), (28, 9)):
        d.polygon([(x, y), (x - 1, y - 4), (x + 2, y - 1)], fill=PAL["R"])
    add_outline(img)
    return img


EMBLEMS = {"campaign": emblem_campaign, "voyage": emblem_voyage, "endless": emblem_endless, "bossrush": emblem_bossrush}

# 12x12 interface icons, drawn in the light text color so they sit inline without boxes
ICONS = {
    "back": ["", "....W.......", "...WW.......", "..WWWWWWWW..", ".WWWWWWWWW..", "..WWWWWWWW..", "...WW.......", "....W......."],
    "settings": ["", ".....WW.....", "..W.WWWW.W..", "...WWWWWW...", "..WWW..WWW..", ".WWW....WWW.", ".WWW....WWW.", "..WWW..WWW..", "...WWWWWW...", "..W.WWWW.W..", ".....WW....."],
    "help": ["", "...WWWWW....", "..WW...WW...", ".......WW...", "......WW....", ".....WW.....", ".....WW.....", "", ".....WW.....", ".....WW....."],
    "book": ["", "..WWW..WWW..", ".WhhhW.hhhW.", ".WhhhW.hhhW.", ".WhhhW.hhhW.", ".WhhhW.hhhW.", ".WhhhW.hhhW.", ".WWWWWWWWWW."],
    "stall": ["", ".RWRWRWRWR..", "RWRWRWRWRW..", ".W.......W..", ".W..AA...W..", ".W.AAAA..W..", ".WNNNNNNNW..", ".W.......W.."],
    "crew": ["", "..WW....WW..", ".WWWW..WWWW.", "..WW....WW..", ".WWWW..WWWW.", "WWWWWWWWWWWW", "WWWWWWWWWWWW"],
    "wifi": ["", "..WWWWWWWW..", ".W........W.", "...WWWWWW...", "..W......W..", "....WWWW....", "...W....W...", ".....WW.....", ".....WW....."],
    "globe": ["", "....WWWW....", "..WW.WW.WW..", ".W..W..W..W.", ".WWWWWWWWWW.", ".W..W..W..W.", ".WWWWWWWWWW.", ".W..W..W..W.", "..WW.WW.WW..", "....WWWW...."],
    "play": ["", "..WW........", "..WWWW......", "..WWWWWW....", "..WWWWWWWW..", "..WWWWWW....", "..WWWW......", "..WW........"],
    "check": ["", "", "..........W.", ".........WW.", "W.......WW..", "WW.....WW...", ".WW...WW....", "..WW.WW.....", "...WWW......"],
}


def bg_seachart():
    """An old sea chart of the islands, for the campaign map."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (24, 46, 58), (14, 30, 42), 0, 180)
    d = ImageDraw.Draw(img)
    rnd = random.Random(77)
    for _ in range(90):  # sea ripples
        x, y = rnd.randrange(320), rnd.randrange(180)
        d.line([(x, y), (x + 3, y)], fill=(40, 70, 82))
    land, shore = (58, 78, 52), (150, 136, 96)
    # a loose archipelago: Luzon, the Visayas, Mindanao, Palawan
    for poly in (
        [(120, 10), (150, 8), (160, 30), (150, 60), (164, 76), (150, 84), (132, 70), (126, 44)],
        [(150, 92), (176, 90), (190, 104), (170, 110), (150, 104)],
        [(196, 96), (214, 100), (210, 116), (194, 112)],
        [(120, 100), (140, 104), (134, 118), (118, 114)],
        [(170, 128), (220, 124), (236, 146), (210, 166), (176, 160), (164, 144)],
        [(70, 104), (84, 100), (64, 138), (52, 150), (48, 144)],
    ):
        d.polygon(poly, fill=shore)
        inner = [(x + (1 if x < 150 else -1), y + 1) for x, y in poly]
        d.polygon(inner, fill=land)
    for x in range(8, 320, 32):  # chart grid
        for y in range(0, 180, 3):
            d.point((x, y), fill=(36, 60, 72))
    for y in range(8, 180, 32):
        for x in range(0, 320, 3):
            d.point((x, y), fill=(36, 60, 72))
    cx, cy = 286, 146  # compass rose
    d.line([(cx, cy - 16), (cx, cy + 16)], fill=PAL["h"])
    d.line([(cx - 16, cy), (cx + 16, cy)], fill=PAL["h"])
    d.polygon([(cx, cy - 16), (cx - 3, cy), (cx + 3, cy)], fill=PAL["R"])
    return img


def bg_tindahan():
    """A market stall at night, lanterns lit, for the tindahan."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (16, 12, 28), (40, 26, 40), 0, 120)
    stars(img, 30, 88, 60)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 132, 320, 180], fill=(46, 34, 30))
    d.rectangle([40, 50, 280, 132], fill=(60, 40, 30))                   # the stall
    d.polygon([(28, 52), (160, 20), (292, 52)], fill=(120, 96, 52))      # nipa roof
    for x in range(40, 292, 8):
        d.line([(x, 52), (x - 4, 58)], fill=(96, 74, 40))
    for x in (60, 120, 200, 260):                                        # wares on shelves
        d.rectangle([x - 10, 76, x + 10, 78], fill=(92, 60, 40))
        d.ellipse([x - 8, 66, x - 2, 76], fill=PAL["A"])
        d.rectangle([x + 1, 68, x + 7, 76], fill=PAL["C"])
    d.rectangle([40, 104, 280, 132], fill=(84, 56, 36))                  # counter
    d.line([(40, 104), (280, 104)], fill=(120, 84, 52))
    for x in (40, 280):
        d.rectangle([x - 3, 50, x + 3, 132], fill=(40, 26, 20))
    for x in (90, 160, 230):                                             # lanterns
        d.line([(x, 52), (x, 60)], fill=(40, 26, 20))
        glow_disc(img, x, 66, 5, (255, 186, 72))
        d.ellipse([x - 5, 60, x + 5, 72], fill=PAL["A"])
    return img


def bg_pier():
    """The pier at Tondo at night, boats waiting, for co-op."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (12, 14, 30), (34, 30, 52), 0, 110)
    stars(img, 50, 99, 90)
    moon(img, 60, 34, 12)
    sea(img, 110, (14, 30, 44), (8, 18, 30), 5)
    moon_path(img, 60, 112, (60, 90, 110))
    d = ImageDraw.Draw(img)
    d.rectangle([150, 118, 320, 126], fill=(70, 50, 36))                 # the pier
    for x in range(156, 320, 18):
        d.rectangle([x, 126, x + 3, 160], fill=(46, 32, 24))
    for x in (176, 236, 296):                                            # posts with lamps
        d.rectangle([x, 96, x + 2, 118], fill=(46, 32, 24))
        glow_disc(img, x + 1, 94, 3, (255, 200, 110))
        d.ellipse([x - 1, 91, x + 3, 96], fill=PAL["Y"])
    for i, x in enumerate((40, 96)):                                     # balangay moored
        img.alpha_composite(up(balangay(i % 2), 2), (x, 116))
    return img


MENU_BACKGROUNDS = {"seachart": bg_seachart, "tindahan": bg_tindahan, "pier": bg_pier}

# ---------------------------------------------------------------- legends of the islands: Lam-ang and Urduja
# Lam-ang: the Ilocano epic hero who spoke at birth; a red putong, an abel-woven vest, a rooster feather.
HEROES["lamang"] = {
    "body": [
        "..........Y.....",
        ".........YR.....",
        "....RRRRRRR.....",
        "...RRWRRWRRR....",
        "....DFFFFFFD....",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FFffFF.....",
        "......FFFF......",
        "...BBwBBwBBB....",
        "..BBwBBwBBwBB...",
        "..FBBwBBwBBBF...",
        "...wBBwBBwBB....",
        "....bbbbbbb.....",
    ],
    "legs": ["....FF....FF....", ".....FF..FF....."],
}
# Urduja: warrior princess of Tawalisi, a gold circlet, long hair and a red-and-gold baro.
HEROES["urduja"] = {
    "body": [
        "................",
        ".....DDDDDD.....",
        "....DDYYYYDD....",
        "...DDYAYYAYDD...",
        "...DDFFFFFFDD...",
        "...DFEFFFEFfD...",
        "...DFFFFFFFfD...",
        "...DDFFMMFFDD...",
        "....D.FFFF.D....",
        "...RRRYRRYRRR...",
        "..RRyRRRRRRyRR..",
        "..FRRRYYYYRRRF..",
        "...rRRRRRRRRr...",
        "...rrrrrrrrrr...",
    ],
    "legs": ["....FF....FF....", ".....FF..FF....."],
}

# ---------------------------------------------------------------- legends from the epics, and the gunsmith
# Aliguyon of the Ifugao Hudhud: red headband with a white feather, bare chest, brass armlets, a striped wanoh.
HEROES["aliguyon"] = {
    "body": [
        ".........w......",
        ".........ww.....",
        "....DDDDDDw.....",
        "...DRRRRRRD.....",
        "....DFFFFFFD....",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FFffFF.....",
        "......FFFF......",
        "...FFFFFFFFF....",
        "..FyFFFFFFFyF...",
        "..F.FFFffFF.F...",
        "....RRbRRbRR....",
        "....RRRbbRRR....",
    ],
    "legs": ["....FF....FF....", ".....FF..FF....."],
}
# Sulayman of Mantapuli, brother of Indarapatra: a gold-edged red turban and a royal purple jacket.
HEROES["sulayman"] = {
    "body": [
        "................",
        ".....YYYYYY.....",
        "....YRRRRRRY....",
        "...YRRYRRYRRY...",
        "....DFFFFFFD....",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FDDDDF.....",
        "......FFFF......",
        "...MMMYMMMMM....",
        "..MMMYMMMMMMM...",
        "..FMMYYYYYMMF...",
        "...MMMMMMMMM....",
        "....yyyyyyy.....",
    ],
    "legs": ["....bb....bb....", ".....bb..bb....."],
}
# Tuwaang of Kuaman: a red Manobo headcloth, a black jacket embroidered in red, lightning at his side.
HEROES["tuwaang"] = {
    "body": [
        "................",
        ".....rrrrrr.....",
        "....rRRRRRRr....",
        "...rRRrRRrRR.C..",
        "....DFFFFFFD.C..",
        "....FEFFFEFf.C..",
        "....FFFFFFFf....",
        ".....FFffFF.....",
        "......FFFF......",
        "...DDRDDRDDD....",
        "..DDRDDRDDRDD...",
        "..FDDDCCDDDDF...",
        "...DDDDDDDDD....",
        "....RRRRRRR.....",
    ],
    "legs": ["....DD....DD....", ".....DD..DD....."],
}
# Pira, heir of Panday Pira: an orange headscarf, a smith's leather apron over a white shirt.
HEROES["pira"] = {
    "body": [
        "................",
        ".....OOOOOO.....",
        "....OOOOOOOO....",
        "...OODDDDDDOO...",
        "...ODFFFFFFDO...",
        "....FEFFFEFf....",
        "....FFFFFFFf....",
        ".....FFMMFF.....",
        "......FFFF......",
        "...wwNNNNNww....",
        "..wwNNNNNNNww...",
        "..FwNNyNNNNwF...",
        "...wNNNNNNNw....",
        "....nnnnnnn.....",
    ],
    "legs": ["....nn....nn....", ".....nn..nn....."],
}
SKILL_ICONS.update({
    "aliguyon": [  # Paikot: a spinning top (trumpo), with the wind of its spin
        "",
        "......nn........",
        ".....NNNN.......",
        "....NyNNyN......",
        "...NNNNNNNN.....",
        "..WNyNNNNyNW....",
        "...NNNNNNNN.....",
        "....NNNNNN......",
        ".....NNNN.......",
        "......SS........",
        "......S.........",
        "..W.......W.....",
    ],
    "sulayman": [  # Lipad: a wing over a golden blade
        "",
        "..........WW....",
        "........WWWW....",
        "......WWWWW.....",
        "....WWWWWW......",
        "..WWWWWWW.......",
        ".WWWWWW.........",
        "..WWWW..YY......",
        "...WW..YY.......",
        "......YY........",
        ".....YYYYY......",
    ],
    "tuwaang": [  # Sakay sa Kidlat: the bolt he rides
        "",
        "........YY......",
        ".......YYC......",
        "......YYC.......",
        ".....YYYYY......",
        ".......YYC......",
        "......YYC.......",
        ".....YYC........",
        "....YC..........",
        "...Y............",
    ],
    "pira": [  # Lantakang Bantay: a swivel gun on its post
        "", "", "",
        "...........y....",
        "..yyyyyyyyyyy...",
        ".yAAAAAAAAAAAY..",
        "..yyyyyyyyyyy...",
        "......nn........",
        ".....nNNn.......",
        "....nn..nn......",
    ],
})

# ---------------------------------------------------------------- guardian animation
# Every guardian gets a full set of poses built from the same pixel map, so the
# moves stay on-model: idle breathing, a 4-step walk, a two-beat attack, a tucked
# dodge roll and a hurt recoil. All frames face right; the game mirrors them.
def leg_char(name):
    return next(c for c in HEROES[name]["legs"][0] if c != ".")


def body_img(name, legs):
    h = HEROES[name]
    return rows_to_img(h["body"] + [legs], outline=False)


def offset(img, dx=0, dy=0):
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.alpha_composite(img, (max(dx, 0), max(dy, 0)), (max(-dx, 0), max(-dy, 0)))
    return out


def lift_top(img, y_split, dy):
    """Move the rows above `y_split` by `dy` (a breath or a step bob), keep the legs planted."""
    out = img.copy()
    top = img.crop((0, 0, img.width, y_split))
    ImageDraw.Draw(out).rectangle([0, 0, img.width, y_split - 1 + max(dy, 0)], fill=(0, 0, 0, 0))
    out.alpha_composite(top, (0, dy))
    return out


def recolor(img, fn):
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            p = px[x, y]
            if p[3]:
                px[x, y] = fn(p[:3]) + (p[3],)
    return out


def hero_pose(name, pose, f):
    c = leg_char(name)
    stand = HEROES[name]["legs"][0]
    if pose == "idle":
        img = body_img(name, stand)
        if f == 1:
            img = lift_top(img, 9, 1)            # shoulders drop on the out-breath
    elif pose == "walk":
        strides = [f"...{c}{c}.....{c}{c}....", HEROES[name]["legs"][1],
                   f"....{c}{c}.....{c}{c}...", f"......{c}{c}{c}{c}......"]
        img = body_img(name, strides[f])
        if f % 2 == 1:                           # body rises on the passing step, legs stretch
            img = offset(img, 0, -1)
            ImageDraw.Draw(img).rectangle([0, 14, 15, 14], fill=(0, 0, 0, 0))
            img.alpha_composite(rows_to_img([""] * 14 + [strides[f]], outline=False))
    elif pose == "attack":
        if f == 0:                               # wind up: weight on the back foot
            img = offset(body_img(name, f"..{c}{c}.....{c}{c}....."), -1, 0)
        else:                                    # strike: lunge, lead arm thrown out
            img = offset(body_img(name, f"...{c}{c}......{c}{c}.."), 1, 0)
            ImageDraw.Draw(img).point([(15, 10), (15, 11)], fill=PAL["F"])
    elif pose == "roll":
        ball = body_img(name, stand).resize((12, 12), Image.NEAREST)
        img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
        img.alpha_composite(ball, (2, 3))
        img = img.rotate(-90 * f, resample=Image.NEAREST, center=(8, 9))
    elif pose == "hurt":
        img = offset(body_img(name, f".{c}{c}......{c}{c}....."), -1, 1)
        img = recolor(img, lambda p: (min(255, p[0] + 45), int(p[1] * 0.82), int(p[2] * 0.82)))
    else:
        raise ValueError(pose)
    return add_outline(img)


HERO_POSES = {"idle": 2, "walk": 4, "attack": 2, "roll": 4, "hurt": 1}

# Lam-ang's white dog, mid-run (two frames)
ASO = [
    "", "", "", "", "",
    "...........ww...",
    "..........wwEw..",
    ".w........wwwwk.",
    "..w.wwwwwwwww...",
    "...wwwwwwwwww...",
    "...wwwwwwwwh....",
    "...ww.h...ww....",
    "..ww..h....ww...",
]
ASO_B = ASO[:11] + ["....wwh..wwh....", "....w.....w....."]

# ---------------------------------------------------------------- weapons found in chests, and the new ones
WEAPONS.update({
    # bangkaw: a throwing spear with a leaf-shaped iron head
    "bangkaw": [
        "", "", "", "", "", "",
        "............SS..",
        "nnNNNNNNNNNySSWS",
        "............SS..",
    ],
    # lingganay: the babaylan's bronze bell; its ring scatters spirits
    "lingganay": [
        "", "", "", "",
        "...........yy...",
        ".........yyAAy..",
        "..nnNNNyyAAAAAy.",
        "..nNNNNyyAAYAAy.",
        ".........yyAAy..",
        "...........yy...",
    ],
    # baston: rattan sticks of arnis / eskrima (fast melee that knocks foes back)
    "baston": [
        "", "", "", "",
        "............Q...",
        "..........QQ....",
        "........QQ......",
        "......qQ........",
        "....qQ.....QQ...",
        "..qQ.....QQ.....",
        ".......QQ.......",
        ".....qQ.........",
        "...qQ...........",
    ],
    # buntot pagi: stingray-tail whip; the barbs carry venom (long, narrow melee)
    "buntot_pagi": [
        "", "", "", "", "", "",
        ".nn.............",
        ".nnshshshshshsh.",
        "...............s",
    ],
    # barang: a bamboo tube of spirit beetles, the sorcery Siquijor is feared for
    "barang": [
        "", "", "", "", "",
        "..........gGg...",
        ".qQQQQQqnnGgGg..",
        ".qqqqqqqnnGGGg..",
        "..........gGg...",
    ],
    # barong: the leaf-shaped blade of the Tausug; a clean cut sometimes lands twice as hard
    "barong": [
        "", "", "", "",
        "..........SS....",
        ".nnyyy..SSSWSS..",
        ".nnyyySSSWWWSSS.",
        "........SSSSS...",
        "..........SS....",
    ],
    # talibong: the long, single-edged Visayan blade; its cuts bleed
    "talibong": [
        "", "", "", "", "",
        "...........SSSS.",
        ".nNyy.SSSSSSWWS.",
        ".nNyySSSSSSSS...",
        "....y...........",
    ],
    # lambat: a fisher's throwing net, weighted at the edges; it holds what it lands on
    "lambat": [
        "", "", "",
        "........w.w.w...",
        ".......w.w.w.w..",
        "......wwwwwwwww.",
        ".nnNNw.w.w.w.w..",
        "......wwwwwwwww.",
        ".......w.w.w.w..",
        "........s.s.s...",
    ],
})

PROJECTILES.update({
    "shot_spear": ["........", "........", "......S.", "nNNNNySW", "......S."],
    "shot_chime": ["........", "..AAA...", ".A...A..", ".A.Y.A..", ".A...A..", "..AAA..."],
    "shot_beetle": ["........", "..g.g...", ".gGGGg..", "gGCGGGg.", ".gGGGg..", "..g.g..."],
    "shot_net": ["w.w.w...", ".www....", "wwWww...", ".www....", "w.w.w...", ""],
})

# ---------------------------------------------------------------- creatures of Apayao and Negros
# Four more from the lower mythology (Maximo Ramos's bestiary and the regional accounts):
# the wakwak night bird, the amomongo ape of Kanlaon, the nuno sa punso, and the river siyokoy.
# Each has its own four-frame cycle.
WAKWAK_UP = [
    "",
    ".k............k.",
    ".kD..........Dk.",
    "..kD...DD...Dk..",
    "..kDD.DDDD.DDk..",
    "...kDDXDDXDDk...",
    "....DDDHHDDD....",
    ".....DDDHDD.....",
    ".....DDDDDD.....",
    "......DrrD......",
    "......D..D......",
    ".....HH..HH.....",
]
WAKWAK_FLAT = [
    "", "", "",
    ".......DD.......",
    "......DDDD......",
    ".kkkDDXDDXDDkkk.",
    "kDDDDDDHHDDDDDDk",
    ".....DDDHDD.....",
    ".....DDDDDD.....",
    "......DrrD......",
    "......D..D......",
    ".....HH..HH.....",
]
WAKWAK_DOWN = [
    "", "", "",
    ".......DD.......",
    "......DDDD......",
    "....kDXDDXDk....",
    "...kDDDHHDDDk...",
    "..kDD.DDHD.DDk..",
    ".kD...DDDD...Dk.",
    ".k....DrrD....k.",
    "......D..D......",
    ".....HH..HH.....",
]
AMOMONGO = [
    "",
    "....hhhhhh......",
    "...hwwwwwwh.....",
    "...hwfEffEh.....",
    "...hwffffwh.....",
    "...hwfrrfwh.....",
    "..hhwwwwwwhh....",
    ".hwwwwwwwwwwh...",
    "hwwhwwwwwwhwwh..",
    "hwh.wwwwww.hwh..",
    "hwh.wwwwww.hwh..",
    "SSh.hwwwwh.hSS..",
    "....hww.hww.....",
    "....hh...hh.....",
]
AMOMONGO_B = AMOMONGO[:11] + [".SSh.hwwwwh.hSS.", "....hww..hww....", "...hh.....hh...."]
# crouched to leap: everything sinks two rows, the arms swing back
AMOMONGO_CROUCH = ["", "", ""] + AMOMONGO[1:8] + ["hwwhwwwwwwhwwh..", "SSh.wwwwww.hSS..", "...hhww.hwwhh...", "...hh.....hh...."]
NUNO = [
    "", "", "",
    "......FFFF......",
    ".....FFFFFF.....",
    ".....FEFFEF.....",
    ".....FFffFF.....",
    "....wWWWWWWw..n.",
    "....wWWWWWWw..n.",
    "...gwWWWWWWwg.n.",
    "...ggwWWWWwgg.n.",
    "....ggwWWwgg..n.",
    "..nNNNNNNNNNNn..",
    ".nNNNnNNNnNNNNn.",
    "nNNnNNNNNNNnNNNn",
]
NUNO_B = NUNO[:7] + ["....wWWWWWWw...n", "....wWWWWWWw...n", "...gwWWWWWWwg..n", "...ggWWWWWWgg..n", "....ggwWWwgg...n"] + NUNO[12:]
SIYOKOY = [
    "",
    ".....T.TT.T.....",
    "......gGGg......",
    ".....gGGGGg.....",
    "....gGWEGWEg....",
    "....gGGGGGGg....",
    "....TgGrrGgT....",
    "...T.gGGGGg.T...",
    "..TG.gGCCGg.GT..",
    "..G..gGCCGg..G..",
    "....gGGCCGGg....",
    ".....gGGGGg.....",
    "......gGGg......",
    ".....TTggTT.....",
    "....TT....TT....",
]
SIYOKOY_B = SIYOKOY[:12] + ["......gGGg......", "......TggT......", ".....TT..TT....."]
ENEMIES.update({
    "wakwak": [WAKWAK_UP, WAKWAK_FLAT, WAKWAK_DOWN, WAKWAK_FLAT],
    "amomongo": [AMOMONGO, shift_up(AMOMONGO, 1), AMOMONGO_B, shift_up(AMOMONGO_B, 1)],
    "nuno": [NUNO, NUNO, NUNO_B, NUNO_B],
    "siyokoy": [SIYOKOY, shift_up(SIYOKOY, 1), SIYOKOY_B, shift_up(SIYOKOY_B, 1)],
})


def creature_cycle(frames):
    """Four frames for every creature: drawn four-frame cycles as they are; the older two-frame
    ones get a step in between, the body risen a pixel on the passing frame, so they bob."""
    imgs = [rows_to_img(rows) for rows in frames]
    if len(imgs) == 4:
        return imgs
    a, b = imgs
    return [a, offset(b, 0, -1), a, b]


PROJECTILES.update({
    "shot_water": ["", "..CC....", ".CVWC...", ".CVVCT..", "..CCT...", ""],
    "shot_curse": ["..g.g...", ".gGXGg..", "gGXXXGg.", ".gGXGg..", "..g.g..."],
})


# a banga: the clay water jar of every household, standing on the islands with something inside
BANGA = [
    "", "", "",
    ".....nnnnnn.....",
    "....nNQQQQNn....",
    ".....nNNNNn.....",
    "....nNNNNNNn....",
    "...nNNyyyyNNn...",
    "..nNNNNNNNNNNn..",
    "..nNQNNNNNNNNn..",
    "..nNNyNNyNNyNn..",
    "...nNNNNNNNNn...",
    "....nnNNNNnn....",
    ".....nnnnnn.....",
]


# ---------------------------------------------------------------- the gunsmiths of Tondo, and more blades
# Five centuries without a conqueror, and the islands cast their own guns: the lantaka's bronze-founders
# also made the luthang (matchlock), pistols, bell-mouthed escopeta and the long kulebrina (culverin).
# The sumpak is a village pipe gun. All point right, like every weapon.
WEAPONS.update({
    "sundang": [
        "", "", "", "", "",
        "..........SSS...",
        ".nnNy..SSSSSWS..",
        ".nnNySSSSSSSSWS.",
        "......SSSSSSSS..",
    ],
    "gunong": [
        "", "", "", "", "",
        "..y.............",
        ".yNNNyySSSSSW...",
        "..y...ysssss....",
    ],
    "tungkod": [
        "", "", "", "", "", "", "",
        "sNNNNNNNNNNNNNNs",
        "snnnnnnnnnnnnnns",
    ],
    "pana_apoy": [
        "", "",
        "....nN..........",
        "...n..N.........",
        "..n....N........",
        "..n.....N....O..",
        ".n......N...OYO.",
        ".wNNNNNNNNNNyYW.",
        ".n......N...OYO.",
        "..n.....N....O..",
        "..n....N........",
        "...n..N.........",
        "....nN..........",
    ],
    "pistola": [
        "", "", "", "",
        "....s...........",
        "....sSSSSSSSSSS.",
        "...NNNNNNNyy....",
        "..NNN.y.........",
        ".nNN............",
        ".nn.............",
    ],
    "luthang": [
        "", "", "", "",
        "....R...........",
        "....yX..........",
        "..NNNNSSSSSSSSSS",
        ".nNNNNNNNNNNNs..",
        "nnNN.y..........",
        "nn..............",
    ],
    "escopeta": [
        "", "", "", "",
        ".............sS.",
        "...yySSSSSSSSSS.",
        ".nNNNNNNNNNNNsS.",
        "nnN.y........sS.",
        "nn..............",
    ],
    "sumpak": [
        "", "", "", "",
        "...sssssssssss..",
        "..SSSSSSSSSSSSS.",
        "...ssss.R.......",
        "...NN...........",
        "..nNN...........",
        "..nn............",
    ],
    "kulebrina": [
        "", "", "", "",
        "..yyy...........",
        ".yAAAyyyyyyyyyyy",
        "kyAAAAAAAAAAAAAY",
        ".yAAAyyyyyyyyyyy",
        "..yyy...........",
        "...nn......nn...",
    ],
})

PROJECTILES.update({
    "shot_bullet": ["", "", "", ".AYYW...", ".AYYW...", ""],
    "shot_pellet": ["", "", "", "...SW...", "...sS...", ""],
    "shot_cannon": ["..kkkk..", ".kSssskA", "kSWsssk.", "kSssssk.", "kssssKk.", ".kssKk..", "..kkkk.."],
})

# the flash at a gun's mouth, pointing right (the game turns it along the aim)
MUZZLE = [
    "...O..O.",
    "....YO..",
    ".AYWWYYA",
    "AYWWWWYY",
    ".AYWWYYA",
    "....YO..",
    "...O..O.",
]


# ---------------------------------------------------------------- effects: dust, sparks, puffs, glints
def dust_fx(f):
    """Footstep / roll dust: a puff that grows and thins out (8x8)."""
    img = Image.new("RGBA", (8, 8), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = 1.5 + f * 1.2
    al = (200, 150, 90)[f]
    for cx, cy, k in ((3.5, 4.5, 1.0), (2, 5.5, 0.7), (5.5, 5, 0.8)):
        rr = r * k
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(206, 196, 170, al))
    return img


def hit_fx(f):
    """Impact spark when a blow or shot lands (8x8)."""
    rows = [
        ["...Y....", "...W....", ".Y.W.Y..", "..WWW...", "YWWVWWY.", "..WWW...", ".Y.W.Y..", "...W...."],
        ["Y......Y", ".Y....Y.", "...WW...", "..W..W..", "..W..W..", "...WW...", ".Y....Y.", "Y......Y"],
    ][f]
    return rows_to_img(rows, 8, 8, outline=False)


def sparkle_fx(f):
    """Glints for chests, upgrades and pickups (8x8)."""
    rows = [
        ["........", "...Y....", "...Y....", ".YYWYY..", "...Y....", "...Y....", "........", "........"],
        ["Y.....Y.", "........", "...W....", "..WYW...", "...W....", "........", "Y.....Y.", "........"],
    ][f]
    return rows_to_img(rows, 8, 8, outline=False)


def heal_fx(f):
    """A rising green cross when health returns (8x8)."""
    rows = [
        ["........", "........", "...G....", "..GVG...", "...G....", "........", "........", "........"],
        ["...G....", "..GVG...", "...G....", "........", "......G.", ".G...GVG", "GVG...G.", ".G......"],
    ][f]
    return rows_to_img(rows, 8, 8, outline=False)


def poof_fx(f):
    """Smoke puff when a creature is banished (16x16)."""
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = 3 + f * 2
    al = (230, 170, 90)[f]
    for a in range(0, 360, 60):
        cx = 8 + math.cos(math.radians(a + f * 20)) * (2 + f * 2)
        cy = 8 + math.sin(math.radians(a + f * 20)) * (2 + f * 2)
        d.ellipse([cx - r / 2, cy - r / 2, cx + r / 2, cy + r / 2], fill=(200, 190, 210, al))
    if f == 0:
        d.ellipse([5, 5, 10, 10], fill=PAL["W"] + (255,))
    return img


# mutya: charms dropped by bosses (16x16)
RELICS = {
    # Pangil ng Bungisngis: the laughing giant's tusk
    "pangil_bungisngis": [
        "", "",
        "........HW......",
        ".......HWW......",
        "......HHW.......",
        ".....HHW........",
        "....HHW.........",
        "...HHH..........",
        "..hHH...........",
        "..hh............",
        "..yy............",
        ".yAAy...........",
        "..yy............",
    ],
    # Gintong Buhok ng Tikbalang: three golden hairs from its mane
    "buhok_tikbalang": [
        "", "",
        "...Y.....Y......",
        "....Y...Y...Y...",
        "....Y..Y...Y....",
        ".....Y.Y..Y.....",
        ".....Y.Y.Y......",
        "......YYY.......",
        "......YAY.......",
        ".......A........",
        "......yAy.......",
        "......yyy.......",
    ],
    # Mutya ng Kapre: the kapre's white stone, said to grant wishes
    "mutya_kapre": [
        "", "", "",
        ".....wwwww......",
        "....wWWWWWw.....",
        "...wWWHWWWWw....",
        "...wWHWWWWWw....",
        "...wWWWWWWHw....",
        "...wWWWWWHHw....",
        "....wWWWHHw.....",
        ".....wwwww......",
    ],
    # Kaliskis ng Bakunawa: a scale from the moon-eater, cold and shining
    "kaliskis_bakunawa": [
        "", "",
        "......TTTT......",
        ".....TCCCCT.....",
        "....TCVVCCCT....",
        "....TCVCCCCT....",
        "....TCCCCCtT....",
        ".....TCCCtT.....",
        ".....TtCttT.....",
        "......TttT......",
        ".......TT.......",
    ],
}


def ring_fx(color, width=2):
    """A thin ring, scaled in game: Banog's kalasag and Urduja's rally (32x32)."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([1, 1, 30, 30], outline=color + (230,), width=width)
    d.ellipse([4, 4, 27, 27], outline=color + (90,), width=1)
    return img


# ---------------------------------------------------------------- loot: the kaban and the hasaan
CHEST = [
    "", "", "",
    "...nnnnnnnnnn...",
    "..nNNNNNNNNNNn..",
    "..nyyyyyyyyyyn..",
    "..nNNNNyyNNNNn..",
    "..nNNNNAYNNNNn..",
    "..nNNNNyyNNNNn..",
    "..nyyyyyyyyyyn..",
    "..nNNNNNNNNNNn..",
    "..nnnnnnnnnnnn..",
]
CHEST_OPEN = [
    "",
    "...nnnnnnnnnn...",
    "..nNNNNNNNNNNn..",
    "..nyyyyyyyyyyn..",
    "..nkkkkkkkkkkn..",
    "..nkYkAkkYkkkn..",
    "..nyyyyyyyyyyn..",
    "..nNNNNNNNNNNn..",
    "..nNNNNNNNNNNn..",
    "..nyyyyyyyyyyn..",
    "..nNNNNNNNNNNn..",
    "..nnnnnnnnnnnn..",
]
ITEMS.update({
    # hasaan: whetstone, sharpens whatever weapon you carry (+1 level)
    "whetstone": [
        "", "", "", "",
        "........Y.......",
        "...SSSSSSSSs....",
        "..SSWWSSSSSSs...",
        "..sSSSSSSSSss...",
        "...sssssssss....",
    ],
})

# ---------------------------------------------------------------- Sulu and Ifugao islands
ISLANDS.update({
    # Sulu Sea: white coral sand, reef, houses on stilts over the shallows
    "sulu":   {"ground": (176, 160, 118), "grass": (120, 150, 96), "sand": (226, 214, 176), "deco": "coral", "big": "stilt"},
    # Ifugao: the rice terraces of the Cordillera, guarded by carved bulul
    "ifugao": {"ground": (70, 98, 52), "grass": (130, 160, 70), "sand": (120, 104, 72), "deco": "palay", "big": "bulul"},
    # Taal: ash and black sand around a volcano in a lake, sulfur vents, glowing lava rock
    "taal":   {"ground": (86, 78, 76), "grass": (104, 104, 74), "sand": (62, 56, 58), "deco": "vent", "big": "lavarock",
               "shallows": (130, 160, 70, 80)},
    # Bohol: the Chocolate Hills, grass that browns in the dry season
    "bohol":  {"ground": (96, 112, 52), "grass": (150, 120, 60), "sand": (176, 156, 104), "deco": "mound", "big": "burol"},
    # Palawan: limestone karst towers rising from an emerald lagoon
    "palawan": {"ground": (80, 120, 74), "grass": (110, 160, 90), "sand": (232, 226, 200), "deco": "shard", "big": "karst",
                "shallows": (40, 190, 140, 90)},
})
DECO.update({
    "coral": [
        "", "", "", "",
        "....M...M.......",
        "...MMM.MMM..M...",
        "....M.M.M..MMM..",
        "..M..MMMM...M...",
        ".MMM..MM..M.M...",
        "..M.MMMMMMMM....",
        "....MMMMMMM.....",
        "...wwwwwwwww....",
    ],
    "palay": [
        "", "", "",
        "...Y.....Y......",
        "..YQ.Y..YQ..Y...",
        "...Q.QY..Q.YQ...",
        "...GgQ..GgQ.Q...",
        "..GGgG.GGgGGg...",
        "...GgGGgGgGg....",
        "....gggggggg....",
    ],
})
BIG.update({
    "stilt": [
        "..qqqqqqqqqqqq..",
        ".qQQQQQQQQQQQQq.",
        "qQQqQQQqQQQqQQQq",
        "qQQQQQQQQQQQQQQq",
        ".qqqqqqqqqqqqqq.",
        "..nNNNNNNNNNNn..",
        "..n.n..nn..n.n..",
        "..n.n..nn..n.n..",
        "..n.n..nn..n.n..",
    ],
    "bulul": [
        "",
        "......nnnn......",
        ".....nNNNNn.....",
        ".....NENNEN.....",
        ".....nNNNNn.....",
        "......nNNn......",
        ".....NNNNNN.....",
        "....nN.NN.Nn....",
        "....nN.NN.Nn....",
        ".....NNNNNN.....",
        ".....NN..NN.....",
        "....sssssssss...",
    ],
})


# Apayao: the river forests of the north, Benguet pines and ferns, clear green shallows
ISLANDS["apayao"] = {"ground": (54, 86, 56), "grass": (76, 122, 70), "sand": (150, 140, 110), "deco": "pako", "big": "pine",
                     "shallows": (70, 150, 160, 90)}
DECO["pako"] = [
    "", "", "", "",
    "....g.....g.....",
    "...gG.g..gG.....",
    "..gG.gGg.G.g....",
    ".gG.gG.GgG..g...",
    "..g.G..gG.......",
    "......gg........",
]
BIG["pine"] = [
    ".......g........",
    "......gGg.......",
    ".....gGGGg......",
    "......gGg.......",
    "....gGGGGGg.....",
    "...gGGGGGGGg....",
    ".....gGGGg......",
    "...gGGGGGGGg....",
    "..gGGGGGGGGGg...",
    "......nn........",
    "......nn........",
    "....ssnnss......",
]


# Kasamaan: the underworld beneath the gate, black stone and bone, a black river lit red from below
ISLANDS["kasamaan"] = {"ground": (44, 30, 38), "grass": (72, 40, 50), "sand": (34, 28, 36), "deco": "buto", "big": "batong_itim",
                       "shallows": (150, 30, 40, 90)}
DECO["buto"] = [
    "", "", "", "", "", "",
    "....H.......H...",
    "...HhH.....HhH..",
    "....H.HHHHH.H...",
    "......hhhhh.....",
    "....H.......H...",
    "...HhH.....HhH..",
    "....H.......H...",
]
BIG["batong_itim"] = [
    ".....kkkkkk.....",
    "....kKKKKKKk....",
    "...kKKkKKKKKk...",
    "...kKKKKKrKKk...",
    "...kKKKKKXKKk...",
    "...kKKkKKrKKk...",
    "...kKKKKKKKKk...",
    "..kKKKKKkKKKKk..",
    "..kKKKKKKKKKKk..",
    "..kkkkkkkkkkkk..",
]


def panel_descent():
    """Chapter 7: steps going down through the open gate, into a country lit red from below."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (4, 2, 6), (70, 14, 20), 0, 180)
    d = ImageDraw.Draw(img)
    for i in range(12):  # the steps, narrowing as they go down
        w = 150 - i * 10
        y = 40 + i * 11
        d.rectangle([160 - w // 2, y, 160 + w // 2, y + 6], fill=(22 + i * 3, 14, 20))
        d.line([(160 - w // 2, y), (160 + w // 2, y)], fill=(60 + i * 6, 24, 30))
    glow_disc(img, 160, 172, 30, (220, 50, 40), ((40, 30), (24, 50), (10, 80)))
    d.rectangle([90, 0, 104, 120], fill=(10, 8, 12))   # the gate's two posts, high above
    d.rectangle([216, 0, 230, 120], fill=(10, 8, 12))
    for x in (124, 140, 156, 172):                      # the crew, small, going down
        d.rectangle([x, 96, x + 3, 104], fill=(14, 10, 14))
        d.point((x + 1, 95), fill=(14, 10, 14))
    return img


def panel_apayao():
    """Chapter 6: the river of Apayao running uphill, and the black gate behind the falls."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (10, 14, 30), (30, 40, 56), 0, 120)
    stars(img, 40, 66, 70)
    d = ImageDraw.Draw(img)
    d.polygon([(0, 120), (70, 40), (130, 90), (190, 30), (260, 80), (320, 50), (320, 180), (0, 180)], fill=(20, 32, 30))
    for x in range(10, 320, 26):  # pines along the ridge
        base = 120 + (x * 7) % 18
        d.polygon([(x, base - 30), (x - 9, base), (x + 9, base)], fill=(16, 40, 30))
    d.rectangle([144, 40, 176, 130], fill=(16, 14, 20))             # the gate, behind the falls
    d.rectangle([150, 46, 170, 130], fill=(4, 2, 6))
    d.line([(160, 46), (160, 130)], fill=(150, 30, 40))              # open a hand's width: red light
    for i in range(6):                                               # backward baybayin on the lintel
        d.rectangle([146 + i * 5, 42, 148 + i * 5, 44], fill=(120, 100, 80))
    for x in range(138, 184, 3):                                     # the falls, pouring UP
        for y in range(40, 132, 6):
            d.line([(x, y + (x % 4)), (x, y + 3 + (x % 4))], fill=(140, 200, 210, 160))
    sea(img, 132, (40, 80, 90), (16, 30, 40), 9, glint=(160, 220, 220))
    for x, y in ((60, 60), (90, 40), (250, 50)):                     # wakwak against the sky
        d.line([(x - 6, y), (x, y + 3), (x + 6, y)], fill=(8, 6, 10), width=2)
    return img


def panel_kasamaan():
    """The omens: Sitan's gate under the red water, his four servants kneeling before it."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (24, 4, 10), (6, 2, 6), 0, 180)
    glow_disc(img, 160, 70, 24, (200, 30, 40), ((30, 20), (18, 40), (8, 70)))
    d = ImageDraw.Draw(img)
    d.rectangle([120, 30, 200, 150], fill=(10, 8, 12))
    d.rectangle([132, 42, 188, 150], fill=(2, 0, 2))
    d.ellipse([150, 70, 156, 74], fill=(255, 76, 56))                # Sitan's eyes in the dark
    d.ellipse([164, 70, 170, 74], fill=(255, 76, 56))
    d.rectangle([0, 150, 320, 180], fill=(14, 6, 10))
    for x, c in ((70, (120, 60, 140)), (110, (70, 120, 60)), (210, (200, 90, 40)), (250, (150, 150, 150))):
        d.ellipse([x - 7, 128, x + 7, 142], fill=c)                  # four servants, heads bowed
        d.polygon([(x - 12, 152), (x + 12, 152), (x + 8, 136), (x - 8, 136)], fill=c)
    return img


def island_theme_fx(img, g, theme):
    """Per-theme touches drawn over a rendered island: terrace walls, turquoise shallows."""
    def land(x, y):
        return 0 <= x < ROOM_W and 0 <= y < ROOM_H and g[y][x] != WATER

    if theme == "ifugao":  # terrace walls: a stone step every third row of land
        d = ImageDraw.Draw(img)
        for y in range(0, ROOM_H, 3):
            for x in range(ROOM_W):
                if g[y][x] == FLOOR and land(x, y - 1):
                    d.line([(x * 16, y * 16), (x * 16 + 15, y * 16)], fill=(96, 84, 64, 255))
                    d.line([(x * 16, y * 16 + 1), (x * 16 + 15, y * 16 + 1)], fill=(60, 52, 40, 255))
    shallows = (60, 200, 190, 90) if theme == "sulu" else ISLANDS[theme].get("shallows")
    if shallows:  # coloured water near the shore: Sulu turquoise, Taal's green lake, Palawan emerald
        fx = Image.new("RGBA", img.size, (0, 0, 0, 0))
        fp = fx.load()
        for y in range(ROOM_H):
            for x in range(ROOM_W):
                if g[y][x] == WATER and any(land(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                    for yy in range(16):
                        for xx in range(16):
                            fp[x * 16 + xx, y * 16 + yy] = shallows
        img.alpha_composite(fx)
    if theme == "kasamaan":  # the river of the underworld: the sea turned black, lit red from below
        px3 = img.load()
        for y in range(ROOM_H):
            for x in range(ROOM_W):
                if g[y][x] != WATER:
                    continue
                for yy in range(16):
                    for xx in range(16):
                        r, gg, bb, a = px3[x * 16 + xx, y * 16 + yy]
                        lum = (r + gg + bb) / 3
                        px3[x * 16 + xx, y * 16 + yy] = (int(18 + lum * 0.55), int(6 + lum * 0.12), int(10 + lum * 0.16), a)
    if theme == "taal":  # drifting ash specks over everything
        rnd = random.Random(31)
        px2 = img.load()
        for _ in range(500):
            x, y = rnd.randrange(img.width), rnd.randrange(img.height)
            px2[x, y] = (150, 144, 140, 255)
    return img


# ---------------------------------------------------------------- yungib (caves)
def make_cave(seed):
    """An underground chamber: rock walls, stalagmites, a still pool. Entry left, exit right."""
    rnd = random.Random(seed)
    g = [[WALL] * ROOM_W for _ in range(ROOM_H)]
    cx, cy = ROOM_W // 2, ROOM_H // 2 + 1
    ph = [rnd.random() * 6.28 for _ in range(3)]
    for y in range(ROOM_H):
        for x in range(ROOM_W):
            a = math.atan2(y - cy, x - cx)
            wob = 0.18 * math.sin(4 * a + ph[0]) + 0.1 * math.sin(7 * a + ph[1])
            if ((x - cx + 0.5) / 10.4) ** 2 + ((y - cy + 0.5) / 5.6) ** 2 < 1 + wob:
                g[y][x] = FLOOR
    for x in range(1, ROOM_W - 1):
        g[cy][x] = FLOOR
    for y in (cy - 1, cy + 1):
        for x in (1, 2, ROOM_W - 3, ROOM_W - 2):
            g[y][x] = FLOOR
    for x in range(ROOM_W):
        g[0][x] = g[ROOM_H - 1][x] = WALL
    for y in range(ROOM_H):
        g[y][0] = g[y][ROOM_W - 1] = WALL
    # an underground pool (shots cross it) and a few stalagmites and rock columns
    px, py = rnd.randrange(7, ROOM_W - 7), rnd.choice([3, ROOM_H - 4])
    for dx in range(-2, 2):
        for dy in (0, 1):
            if g[py + dy][px + dx] == FLOOR and py + dy != cy:
                g[py + dy][px + dx] = WATER
    for _ in range(rnd.randint(5, 8)):
        x, y = rnd.randrange(4, ROOM_W - 4), rnd.randrange(3, ROOM_H - 2)
        if g[y][x] == FLOOR and y != cy and not (cx - 1 <= x <= cx + 2 and abs(y - cy) <= 1):
            g[y][x] = rnd.choice([CRATE, CRATE, PILLAR])
    seen, stack = {(2, cy)}, [(2, cy)]
    while stack:
        x, y = stack.pop()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < ROOM_W and 0 <= ny < ROOM_H and (nx, ny) not in seen and g[ny][nx] == FLOOR:
                seen.add((nx, ny))
                stack.append((nx, ny))
    for y in range(ROOM_H):
        for x in range(ROOM_W):
            if g[y][x] == FLOOR and (x, y) not in seen:
                g[y][x] = WALL
    return g


STALAGMITE = [
    "", "", "",
    ".......s........",
    "......sSs.......",
    "......sSs.......",
    ".....sSSSs......",
    ".....sSWSs...s..",
    "....sSSSSSs.sSs.",
    "....sSSSSSs.sSs.",
    "...sssssssss....",
]
CRYSTAL = [
    "", "",
    ".......C........",
    "......CVC.......",
    "...C..CVC.......",
    "..CVC.CVC..C....",
    "..CVC.CVCC.CC...",
    "..CVCCCVCCCVC...",
    "...ssssssssss...",
]
YUNGIB = [
    "", "",
    "....ssssssss....",
    "...sSSSSSSSSs...",
    "..sSSkkkkkkSSs..",
    ".sSSkKKKKKKkSSs.",
    ".sSkKKKKKKKKkSs.",
    ".sSkKKKKKKKKkSs.",
    ".sSkKKKKKKKKkSs.",
    "sSSkKKKKKKKKkSSs",
    "sssssssssssssss.",
]
HAGDAN = [
    "", "",
    "..nnnnnnnnnnnn..",
    "..nNNNNNNNNNNn..",
    "..n..........n..",
    "..nNNNNNNNNNNn..",
    "..n..........n..",
    "..nNNNNNNNNNNn..",
    "..n..........n..",
    "..nNNNNNNNNNNn..",
    "..nn........nn..",
]


def tile_cave_floor(seed):
    rnd = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (40, 36, 46, 255))
    for _ in range(14):
        img.putpixel((rnd.randrange(16), rnd.randrange(16)), rnd.choice([(52, 46, 58), (30, 26, 36)]) + (255,))
    return img


def tile_cave_wall(seed):
    rnd = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (18, 14, 22, 255))
    d = ImageDraw.Draw(img)
    for _ in range(4):
        x, y = rnd.randrange(16), rnd.randrange(16)
        d.line([(x, y), (x + rnd.randrange(2, 6), y + rnd.randrange(-1, 2))], fill=(34, 28, 40))
    return img


def render_cave(g, seed):
    rnd = random.Random(seed)
    img = Image.new("RGBA", (ROOM_W * 16, ROOM_H * 16), (0, 0, 0, 255))
    stal, crys, rock = rows_to_img(STALAGMITE), rows_to_img(CRYSTAL), rows_to_img(BIG["boulder"])
    for y in range(ROOM_H):
        for x in range(ROOM_W):
            pos = (x * 16, y * 16)
            t = g[y][x]
            if t == WALL:
                img.alpha_composite(tile_cave_wall(rnd.randrange(999)), pos)
                # a lit rock edge where the wall meets the floor below it
                if y + 1 < ROOM_H and g[y + 1][x] != WALL:
                    ImageDraw.Draw(img).line([(pos[0], pos[1] + 15), (pos[0] + 15, pos[1] + 15)], fill=(70, 62, 76, 255))
                continue
            if t == WATER:
                img.alpha_composite(tile_water(rnd.randrange(999), deep=True), pos)
                continue
            img.alpha_composite(tile_cave_floor(rnd.randrange(999)), pos)
            if t == FLOOR and rnd.random() < 0.08:
                img.putpixel((pos[0] + rnd.randrange(3, 12), pos[1] + rnd.randrange(3, 12)), PAL["C"] + (255,))  # glowworm
            if t == CRATE:
                img.alpha_composite(stal if rnd.random() < 0.6 else crys, pos)
            elif t == PILLAR:
                img.alpha_composite(rock, pos)
    return img


def darkness(size=64):
    """A soft hole of light, dark at the edges; drawn huge around the heroes in caves."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    c = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            r = math.hypot(x - c, y - c) / c
            a = 0 if r < 0.2 else min(1, (r - 0.2) / 0.34)
            px[x, y] = (4, 2, 10, int(240 * a))
    return img


# ---------------------------------------------------------------- the tindahan's premium shelf
# ginto: the gold of the old kingdoms, the premium coin
GINTO = [
    "", "", "",
    "......yyyy......",
    "....yyAAAAyy....",
    "...yAAYYYYAAy...",
    "...yAYWYYYYAy...",
    "..yAAYYyyYYAAy..",
    "..yAAYYyyYYAAy..",
    "...yAYYYYYYAy...",
    "...yAAYYYYAAy...",
    "....yyAAAAyy....",
    "......yyyy......",
]
# a stack of ginto for the larger packs
GINTO_STACK = [
    "", "",
    ".....yyyyyy.....",
    "....yAAYYAAy....",
    ".....yyyyyy.....",
    "...yyyyyy.......",
    "..yAAYYAAy..yyy.",
    "...yyyyyy..yAYAy",
    "...yAAYYAy..yyy.",
    "....yyyyy.yAAYAy",
    "..yyyyyy...yyyy.",
    ".yAAYYAAy.yAYAy.",
    "..yyyyyy...yyy..",
]
# a sealed bundle of heroes: the supporter pack
BALUTAN = [
    "", "",
    "......RRRR......",
    ".....RYRRYR.....",
    "......RRRR......",
    "...NNNNyyNNNN...",
    "..NnnnnyynnnnN..",
    "..NnMnnyynnMnN..",
    "..yyyyyyyyyyyy..",
    "..NnnnnyynnnnN..",
    "..NnnMnyynMnnN..",
    "..NnnnnyynnnnN..",
    "...NNNNNNNNNN...",
]


def app_icon_art():
    """The app icon, a crest: the last moon, the Bakunawa's coil beneath it, a kampilan raised before it."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    px = img.load()
    cx, cy, r = 15.5, 13.5, 11.3
    for y in range(32):
        for x in range(32):
            dd = math.hypot(x - cx, y - cy)
            if dd < r:
                shade = math.hypot(x - cx + 4, y - cy + 4) > r + 1.5   # the far side of the moon
                px[x, y] = ((236, 174, 84) if shade else (255, 226, 140)) + (255,)
    d = ImageDraw.Draw(img)
    for (ox, oy, cr) in ((-6, -4, 1.6), (5, -6, 1.2), (-6, 4, 1.2)):        # craters
        d.ellipse([cx + ox - cr, cy + oy - cr, cx + ox + cr, cy + oy + cr], fill=(240, 196, 110))
    # the serpent's coil under the moon, its head rising on the right
    d.arc([3, 13, 28, 31], 15, 165, fill=(40, 132, 128), width=3)
    for a in (40, 75, 110, 145):
        x = 15.5 + 12.5 * math.cos(math.radians(a))
        y = 22 + 9 * math.sin(math.radians(a))
        d.point((round(x), round(y) + 2), fill=PAL["R"])
    d.ellipse([25, 17, 30, 22], fill=(40, 132, 128))
    d.point((27, 18), fill=PAL["X"])
    # the kampilan, upright: forked tip, bright blade, brass guard, red grip
    d.rectangle([14, 3, 17, 22], fill=PAL["K"])                            # the blade's dark edge
    d.line([(14, 2), (13, 0)], fill=PAL["K"])
    d.line([(17, 2), (18, 0)], fill=PAL["K"])
    d.rectangle([15, 4, 16, 22], fill=(214, 224, 222))
    d.point([(15, 4), (16, 5)], fill=PAL["W"])
    d.line([(15, 3), (14, 1)], fill=(214, 224, 222))
    d.line([(16, 3), (17, 1)], fill=(214, 224, 222))
    d.line([(15, 6), (15, 21)], fill=PAL["W"])
    d.rectangle([11, 23, 20, 24], fill=PAL["A"])
    d.rectangle([15, 25, 16, 28], fill=PAL["R"])
    d.rectangle([14, 29, 17, 30], fill=PAL["A"])
    add_outline(img)
    return img


def loading_bg():
    """Loading screen: the Bakunawa coiled around the last moon over a quiet sea."""
    img = Image.new("RGBA", (320, 180), (0, 0, 0, 255))
    dither_gradient(img, (8, 8, 22), (34, 20, 44), 0, 140)
    stars(img, 140, 11, 130)
    glow_disc(img, 160, 70, 30, (240, 200, 150))
    moon(img, 160, 70, 22)
    serpent_arc(img, 160, 70, 34, 0.4, 5.6, 6, (40, 118, 118), (196, 52, 44))
    sea(img, 136, (30, 22, 44), (10, 8, 22), 13, glint=(220, 200, 160))
    moon_path(img, 160, 136, (230, 210, 170))
    balangay_fleet(img, [(40, 150, 1, 0), (250, 154, 1, 1)])
    return img


def animation_sheet():
    """Every guardian pose in a row."""
    order = [(p, f) for p, n in HERO_POSES.items() for f in range(n)]
    cell = 20
    W = 8 + 44 + len(order) * cell + 8
    H = 16 + len(HEROES) * (cell + 4) + 6
    img = Image.new("RGBA", (W, H), (14, 12, 28, 255))
    d = ImageDraw.Draw(img)
    x = 52
    for pose, n in HERO_POSES.items():
        d.text((x + 1, 2), pose.upper()[:n * 3 + 1], fill=(255, 186, 72))
        x += n * cell
    for r, name in enumerate(HEROES):
        y = 16 + r * (cell + 4)
        d.text((6, y + 4), name.upper(), fill=(255, 246, 228))
        for i, (pose, f) in enumerate(order):
            cx = 52 + i * cell
            d.rectangle([cx, y, cx + 17, y + 17], fill=(26, 22, 48))
            img.alpha_composite(hero_pose(name, pose, f), (cx + 1, y + 1))
    return img


# ---------------------------------------------------------------- main
def main():
    import shutil
    for sub in ("sprites", "ui", "screens", "rooms", "story", "portraits", "brand"):
        shutil.rmtree(os.path.join(ASSETS, sub), ignore_errors=True)
    for name in HEROES:
        for f in range(2):
            save(hero_frame(name, f), f"sprites/heroes/{name}_{f}.png")
        for pose, n in HERO_POSES.items():
            for f in range(n):
                save(hero_pose(name, pose, f), f"sprites/heroes/{name}_{pose}_{f}.png")
    for f, rows in enumerate((ASO, ASO_B)):
        save(rows_to_img(rows), f"sprites/heroes/aso_{f}.png")
    for name, frames in ENEMIES.items():
        for f, img in enumerate(creature_cycle(frames)):
            save(img, f"sprites/enemies/{name}_{f}.png")
    save(rows_to_img(AMOMONGO_CROUCH), "sprites/enemies/amomongo_crouch.png")
    for f in range(3):
        save(bakunawa_head(f), f"sprites/enemies/bakunawa_{f}.png")
    for f in range(2):
        save(bakunawa_hump(f), f"sprites/enemies/bakunawa_hump_{f}.png")
        save(bakunawa_tail(f), f"sprites/enemies/bakunawa_tail_{f}.png")
    for name, rows in WEAPONS.items():
        save(rows_to_img(rows), f"sprites/weapons/{name}.png")
    forged_weapons()
    for name, rows in PROJECTILES.items():
        save(rows_to_img(rows, 8, 8, outline=False), f"sprites/projectiles/{name}.png")
    for f in range(2):
        save(slash_fx(f), f"sprites/fx/slash_{f}.png", 4)
        save(fx_boom(f), f"sprites/fx/boom_{f}.png", 4)
    save(fx_bolt(), "sprites/fx/bolt.png", 4)
    save(rows_to_img(MUZZLE, 8, 8, outline=False), "sprites/fx/muzzle.png")
    for f in range(2):
        save(hit_fx(f), f"sprites/fx/hit_{f}.png")
        save(sparkle_fx(f), f"sprites/fx/sparkle_{f}.png")
        save(heal_fx(f), f"sprites/fx/heal_{f}.png")
    for f in range(3):
        save(dust_fx(f), f"sprites/fx/dust_{f}.png")
        save(poof_fx(f), f"sprites/fx/poof_{f}.png")
    save(ring_fx((236, 200, 120), 3), "sprites/fx/ring_shield.png", 4)
    save(ring_fx((255, 140, 100)), "sprites/fx/ring_rally.png", 4)
    save(darkness(), "sprites/fx/darkness.png", 4)
    for name, rows in RELICS.items():
        save(rows_to_img(rows), f"sprites/relics/{name}.png")
    save(rows_to_img(YUNGIB), "sprites/deco/yungib.png")
    save(rows_to_img(HAGDAN), "sprites/deco/hagdan.png")
    save(rows_to_img(CHEST), "sprites/deco/chest_0.png")
    save(rows_to_img(CHEST_OPEN), "sprites/deco/chest_1.png")
    save(rows_to_img(GINTO), "ui/ginto.png")
    save(rows_to_img(GINTO_STACK), "ui/ginto_stack.png")
    save(rows_to_img(BALUTAN), "ui/balutan.png")
    for name, (fn, frames) in BOSS_ART.items():
        for f in range(frames):
            save(fn(f), f"sprites/enemies/{name}_{f}.png")
        save(fn(0), f"portraits/{name}.png")
    for name, rows in ITEMS.items():
        save(rows_to_img(rows), f"sprites/items/{name}.png")
    save(rows_to_img(DAMBANA), "sprites/deco/dambana.png")
    save(rows_to_img(BANGA), "sprites/deco/banga.png")
    save(rows_to_img(AGUNG), "sprites/deco/agung.png")
    boss_props()
    for f in range(2):
        save(balangay(f), f"sprites/deco/balangay_{f}.png")
        save(rows_to_img(shift_up(HALIYA, f)), f"sprites/npc/haliya_{f}.png")
    for theme in ISLANDS:
        save(tile_ground(theme, 3), f"sprites/tiles/ground_{theme}.png")
    save(tile_water(1), "sprites/tiles/water.png")
    save(tile_sand("pulo1", 2), "sprites/tiles/sand.png")
    save(tile_planks(), "sprites/tiles/planks.png")
    for name, rows in {**DECO, **BIG}.items():
        save(rows_to_img(rows), f"sprites/tiles/{name}.png")
    for name, (sz, rows) in UI_ICONS.items():
        save(rows_to_img(rows, sz, sz), f"ui/{name}.png")
    for name, rows in PIPS.items():
        save(rows_to_img(rows, 8, 8, outline=True), f"ui/{name}.png")
    for name, rows in BOONS.items():
        save(rows_to_img(rows), f"ui/boon_{name}.png")
    save(medallion(), "ui/medallion.png", 4)
    save(circle_img(48, (20, 16, 34), (150, 110, 70), alpha=140, ring_w=2), "ui/joystick_base.png", 4)
    save(diamond_img(22, (230, 214, 170), (120, 90, 50), alpha=235), "ui/joystick_knob.png", 4)
    save(button(BTN_ATTACK, (120, 40, 30), PAL["A"]), "ui/btn_attack.png", 4)
    save(button(BTN_DODGE, (24, 50, 60), (150, 200, 200), size=22), "ui/btn_dodge.png", 4)
    save(button(BTN_LIGHT, (60, 44, 16), PAL["Y"]), "ui/btn_skill.png", 4)
    for name, rows in SKILL_ICONS.items():
        save(button(rows, (60, 44, 16), PAL["Y"]), f"ui/skill_{name}.png", 4)
    save(button(BTN_PAUSE, (30, 26, 40), (160, 150, 170), size=22), "ui/btn_pause.png", 4)
    save(button(BTN_ULT, (44, 20, 56), PAL["M"]), "ui/btn_ult.png", 4)
    save(title_bg(), "screens/title_bg.png", SCREEN_SCALE)
    save(select_bg(), "screens/select_bg.png", SCREEN_SCALE)
    save(defeat_bg(), "screens/gameover_bg.png", SCREEN_SCALE)
    save(dawn_bg(), "screens/victory_bg.png", SCREEN_SCALE)
    save(loading_bg(), "screens/loading_bg.png", SCREEN_SCALE)
    save(text_img("MAHARLIKA", 4, (255, 232, 130), (210, 110, 40), depth=3), "screens/logo.png", 4)
    save(baybayin_img("ᜋᜑᜇ᜔ᜎᜒᜃ", 12, (240, 210, 130)), "screens/logo_baybayin.png", 4)
    save(text_img("NILAMON", 3, (255, 130, 110), (150, 24, 34)), "screens/gameover_text.png", 4)
    save(text_img("MALAYA!", 3, (255, 248, 200), (240, 150, 50)), "screens/victory_text.png", 4)
    save(brand_sheet(), "brand/brand_sheet.png", 4)
    save(animation_sheet(), "brand/animation_sheet.png", 4)
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["Q"], "short", ("putong", "vest")), "portraits/kidlat.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["G"], "short", ("salakot", "leaf", "blush")), "portraits/liksi.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["T"], "long", ("flower", "beads")), "portraits/mayumi.png")
    save(portrait(PAL["F"], PAL["f"], (58, 48, 50), PAL["w"], "bun", ("tapis", "wrinkles", "streak", "earrings")), "portraits/amihan.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["H"], "long", ("mask", "beads")), "portraits/haliya.png")
    for name, (head, hair, top, bottom, accent) in VILLAGERS.items():
        for f in range(2):
            save(villager(head, hair, top, bottom, accent, f), f"sprites/npc/{name}_{f}.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["w"], "short", ("salakot",)), "portraits/tonyo.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["M"], "long", ("earrings", "blush")), "portraits/pilar.png")
    save(portrait(PAL["F"], PAL["f"], PAL["h"], PAL["w"], "elder", ("wrinkles", "beads")), "portraits/sela.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["B"], "short", ("kumbong", "beard")), "portraits/amil.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["G"], "short", ("putong_faded",)), "portraits/berto.png")
    save(portrait((176, 112, 72), (134, 80, 52), PAL["h"], PAL["R"], "elder", ("wrinkles", "beads", "earrings")), "portraits/dulnuan.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["T"], "short", ("vest",)), "portraits/celso.png")
    save(portrait((176, 112, 72), (134, 80, 52), PAL["D"], PAL["Q"], "long", ("flower", "beads")), "portraits/tala.png")
    save(portrait(PAL["F"], PAL["f"], PAL["h"], PAL["N"], "elder", ("wrinkles", "beard", "cane")), "portraits/esteban.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["O"], "bun", ("earrings", "tapis", "blush")), "portraits/nena.png")
    save(bakunawa_portrait(), "portraits/bakunawa.png")
    save(portrait(PAL["f"], PAL["n"], PAL["D"], PAL["k"], "short", ("putong", "beads")), "portraits/banog.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["w"], "short", ("earrings",)), "portraits/alon.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["M"], "bun", ("earrings", "beads")), "portraits/dalisay.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["Q"], "short", ("leaf",)), "portraits/hiraya.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["B"], "short", ("putong", "feather", "vest")), "portraits/lamang.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["R"], "long", ("circlet", "earrings")), "portraits/urduja.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["R"], "short", ("putong", "feather", "beads")), "portraits/aliguyon.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["M"], "short", ("circlet", "earrings")), "portraits/sulayman.png")
    save(portrait(PAL["f"], PAL["n"], PAL["D"], PAL["r"], "long", ("putong", "earrings")), "portraits/tuwaang.png")
    save(portrait(PAL["F"], PAL["f"], PAL["D"], PAL["N"], "bun", ("earrings", "blush")), "portraits/pira.png")
    for name, fn in CHAPTER_PANELS.items():
        save(fn(), f"story/{name}.png", SCREEN_SCALE)
    save(panel_apayao(), "story/c6.png", SCREEN_SCALE)
    save(panel_kasamaan(), "story/kasamaan.png", SCREEN_SCALE)
    save(panel_descent(), "story/c7.png", SCREEN_SCALE)
    for name, rows in CHARMS.items():
        save(rows_to_img(rows), f"ui/charm_{name}.png")
    for name, fn in EMBLEMS.items():
        save(fn(), f"ui/mode_{name}.png")
    for name, rows in ICONS.items():
        save(rows_to_img(rows, 12, 12, outline=False), f"ui/icon_{name}.png")
    for name, fn in MENU_BACKGROUNDS.items():
        save(fn(), f"screens/{name}_bg.png", SCREEN_SCALE)
    for name, fn in (("01_mactan", story_mactan), ("02_maharlika", story_maharlika), ("03_legend", story_legend),
                     ("04_haliya", story_haliya), ("05_eclipse", story_eclipse), ("06_call", story_call),
                     ("07_noise", story_noise), ("08_dawn", story_dawn)):
        save(fn(), f"story/{name}.png", SCREEN_SCALE)

    layouts = {}
    plan = [("port", "port", "port", 100)]
    for i in range(1, 5):
        for v, sfx in enumerate("ab"):
            plan.append((f"pulo{i}_{sfx}", "combat", f"pulo{i}", 200 + i * 10 + v))
    for i, theme in enumerate(("sulu", "ifugao", "taal", "bohol", "palawan")):
        for v, sfx in enumerate("ab"):
            plan.append((f"{theme}_{sfx}", "combat", theme, 400 + i * 10 + v))
    for i, sfx in enumerate("abc"):
        g = make_cave(700 + i)
        layouts[f"yungib_{sfx}"] = {"kind": "cave", "grid": g}
        save(render_cave(g, 700 + i), f"rooms/yungib_{sfx}.png", ROOM_SCALE)
    plan.append(("shore", "shore", "shore", 300))
    # the campaign: five chapters of four islands and a boss ground (chapter five fights on the shore)
    for ch, theme in enumerate(("pulo1", "pulo2", "pulo3", "pulo4", "shore"), start=1):
        for n in range(1, 5):
            plan.append((f"c{ch}_{n}", "combat", theme, 500 + ch * 10 + n))
        if ch < 5:
            plan.append((f"c{ch}_5", "arena", theme, 560 + ch))
    # chapter six: the river country of Apayao, and the Berberoka's pool at the source
    for n in range(1, 5):
        plan.append((f"c6_{n}", "combat", "apayao", 600 + n))
    plan.append(("c6_5", "arena", "apayao", 606))
    # chapter seven: down through the gate, into Kasamaan
    for n in range(1, 5):
        plan.append((f"c7_{n}", "combat", "kasamaan", 700 + n))
    plan.append(("c7_5", "arena", "kasamaan", 706))
    for name, kind, theme, seed in plan:
        g = make_island(seed, kind)
        layouts[name] = {"kind": kind, "grid": g}
        save(island_theme_fx(render_island(g, seed, theme), g, theme), f"rooms/{name}.png", ROOM_SCALE)
    with open(os.path.join(ROOT, "src", "game", "rooms.json"), "w") as fh:
        json.dump({"tile": 16, "width": ROOM_W, "height": ROOM_H, "rooms": layouts}, fh)

    art = app_icon_art()
    icon = Image.new("RGBA", (32, 32), (24, 14, 34, 255))
    stars(icon, 8, 5, 32)
    ImageDraw.Draw(icon).rectangle([0, 0, 31, 31], outline=PAL["y"])
    icon.alpha_composite(art)
    up(icon, 32).save(os.path.join(ASSETS, "icon.png"))
    fg = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    fg.alpha_composite(art, (8, 8))
    up(fg, 21).save(os.path.join(ASSETS, "android-icon-foreground.png"))
    bgi = Image.new("RGBA", (48, 48), (24, 14, 34, 255))
    stars(bgi, 16, 7, 48)
    up(bgi, 21).save(os.path.join(ASSETS, "android-icon-background.png"))
    mono = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    ap = art.load()
    for y in range(32):
        for x in range(32):
            if ap[x, y][3]:
                mono.putpixel((x + 8, y + 8), (255, 255, 255, 255))
    up(mono, 21).save(os.path.join(ASSETS, "android-icon-monochrome.png"))
    up(icon, 8).save(os.path.join(ASSETS, "favicon.png"))
    splash = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    splash.alpha_composite(up(art, 2), (0, 0))
    up(splash, 16).save(os.path.join(ASSETS, "splash-icon.png"))

    contact_sheet()
    write_registry()
    print(f"generated {len(MANIFEST)} assets")


def contact_sheet():
    cell, cols = 72, 12
    small = [(r, i) for r, i in MANIFEST if i.width <= 32]
    big = [i for r, i in MANIFEST if i.width > 32 and not r.startswith("brand")]
    rows = math.ceil(len(small) / cols)
    W = cols * cell
    layout, x, y, rowh = [], 0, 0, 0
    for im in big:
        im = up(im, 4) if im.width < 300 else im
        if im.width < 400:
            im = up(im, 2)
        if im.width > W:
            im = im.resize((W, int(im.height * W / im.width)), Image.NEAREST)
        if x + im.width > W:
            x, y, rowh = 0, y + rowh + 6, 0
        layout.append((im, x, y))
        x += im.width + 6
        rowh = max(rowh, im.height)
    sheet = Image.new("RGBA", (W, rows * cell + y + rowh + 14), (10, 24, 30, 255))
    for i, (_, im) in enumerate(small):
        s = 6 if im.width <= 8 else 4 if im.width <= 16 else 2
        t = up(im, s)
        sheet.alpha_composite(t, ((i % cols) * cell + (cell - t.width) // 2, (i // cols) * cell + (cell - t.height) // 2))
    for im, bx, by in layout:
        sheet.alpha_composite(im, (bx, rows * cell + 8 + by))
    sheet.save(os.path.join(ASSETS, "preview.png"))


def write_registry():
    """Emit src/assets.ts with static requires (Metro needs literal paths)."""
    groups = {}
    for root, _, files in os.walk(ASSETS):
        for f in sorted(files):
            rel = os.path.relpath(os.path.join(root, f), ASSETS).split(os.sep)
            if f.endswith(".png") and len(rel) >= 2 and rel[0] != "brand":
                groups.setdefault("/".join(rel[:-1]), []).append(f)
    out = ["// AUTO-GENERATED by tools/generate_assets.py - do not edit.", "", "export const IMG = {"]
    lines = []
    for g in groups:
        prefix = "screen" if g == "screens" else g.split("/")[-1]
        for f in groups[g]:
            lines.append(f"  {prefix}_{f[:-4]}: require('../assets/{g}/{f}'),")
    out += sorted(lines)  # sorted by key, so a rebuild never reorders the file
    out += ["} as const;", "", "export type ImgKey = keyof typeof IMG;", ""]
    with open(os.path.join(ROOT, "src", "assets.ts"), "w") as fh:
        fh.write("\n".join(out))


if __name__ == "__main__":
    main()
