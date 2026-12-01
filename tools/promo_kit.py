"""Export a promo-video kit from the game's own art (docs/PROMO.md is the storyboard that uses it).

    python3 tools/generate_assets.py      # art first, if it changed
    python3 tools/promo_kit.py            # writes dist/promo-kit/ (git-ignored)

Everything is upscaled with nearest-neighbour so the pixels stay crisp at 1920x1080:

  frames/   full 1920x1080 plates: title, every story painting, maps, the lineups below
  sprites/  each hero, creature and great spirit alone at 512 px, every animation frame,
            on transparency (for compositing and for flipbook animation in the edit)
  weapons/  the arsenal at 256 px, plain and in all five forges
"""
import glob
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
ASSETS = os.path.join(ROOT, "assets")
OUT = os.path.join(ROOT, "dist", "promo-kit")
W, H = 1920, 1080
BG = (10, 12, 22, 255)


def load(rel):
    return Image.open(os.path.join(ASSETS, rel)).convert("RGBA")


def crisp(img, size):
    """Scale a pixel-art image by a whole factor to fit `size` (w, h), nearest-neighbour."""
    k = max(1, min(size[0] // img.width, size[1] // img.height))
    return img.resize((img.width * k, img.height * k), Image.NEAREST)


def plate(img):
    """Centre an image on a 1920x1080 night-blue frame, as large as whole-pixel scaling allows."""
    out = Image.new("RGBA", (W, H), BG)
    big = crisp(img, (W, H))
    out.alpha_composite(big, ((W - big.width) // 2, (H - big.height) // 2))
    return out


def lineup(paths, cols, cell):
    """A grid of sprites on one frame: the cast, the bestiary."""
    out = Image.new("RGBA", (W, H), BG)
    rows = (len(paths) + cols - 1) // cols
    x0 = (W - cols * cell) // 2
    y0 = (H - rows * cell) // 2
    for i, p in enumerate(paths):
        s = crisp(load(p), (cell - 16, cell - 16))
        out.alpha_composite(s, (x0 + (i % cols) * cell + (cell - s.width) // 2, y0 + (i // cols) * cell + (cell - s.height) // 2))
    return out


def save(img, rel):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)


def main():
    sys.dont_write_bytecode = True  # importing the generator must not leave __pycache__ in tools/
    sys.path.insert(0, HERE)
    from generate_assets import HEROES  # the roster, in the order the game lists it

    # plates: the title screen with its logo, then every story painting, screen and a few maps
    t = plate(load("screens/title_bg.png"))
    logo = crisp(load("screens/logo.png"), (1200, 300))
    t.alpha_composite(logo, ((W - logo.width) // 2, 220))
    bay = crisp(load("screens/logo_baybayin.png"), (700, 160))
    t.alpha_composite(bay, ((W - bay.width) // 2, 220 + logo.height + 20))
    save(t, "frames/00_title.png")
    for p in sorted(glob.glob(os.path.join(ASSETS, "story", "*.png"))):
        save(plate(Image.open(p).convert("RGBA")), f"frames/story_{os.path.basename(p)}")
    for name in ("victory_bg", "gameover_bg", "loading_bg", "select_bg"):
        if os.path.exists(os.path.join(ASSETS, "screens", f"{name}.png")):
            save(plate(load(f"screens/{name}.png")), f"frames/screen_{name}.png")
    for room in ("c1_1", "c3_2", "c6_1", "c6_5", "shore", "sulu_a", "ifugao_a", "palawan_a", "yungib_a"):
        save(plate(load(f"rooms/{room}.png")), f"frames/map_{room}.png")

    # the lineups
    heroes = [n for n in HEROES if os.path.exists(os.path.join(ASSETS, f"sprites/heroes/{n}_idle_0.png"))]
    save(lineup([f"sprites/heroes/{n}_idle_0.png" for n in heroes], 7, 240), "frames/lineup_heroes.png")
    save(lineup([f"portraits/{n}.png" for n in heroes], 7, 240), "frames/lineup_portraits.png")
    creatures = ["duwende", "manananggal", "tikbalang", "kapre", "sigbin", "santelmo", "tiyanak", "wakwak", "amomongo", "nuno", "siyokoy"]
    save(lineup([f"sprites/enemies/{c}_0.png" for c in creatures], 6, 260), "frames/lineup_creatures.png")
    spirits = ["aswang", "mambabarang", "bungisngis", "oryol", "berberoka", "bakunawa"]
    save(lineup([f"portraits/{b}.png" for b in spirits], 3, 340), "frames/lineup_great_spirits.png")
    guns = ["pistola", "luthang", "escopeta", "sumpak", "kulebrina", "lantaka"]
    save(lineup([f"sprites/weapons/{w}_ginto.png" for w in guns], 6, 300), "frames/lineup_guns_gold.png")

    # sprites alone, every frame, for flipbooks
    for kind in ("heroes", "enemies"):
        for p in glob.glob(os.path.join(ASSETS, "sprites", kind, "*.png")):
            save(crisp(Image.open(p).convert("RGBA"), (512, 512)), f"sprites/{kind}/{os.path.basename(p)}")
    for p in glob.glob(os.path.join(ASSETS, "sprites", "weapons", "*.png")):
        save(crisp(Image.open(p).convert("RGBA"), (256, 256)), f"weapons/{os.path.basename(p)}")

    # a contact sheet of the plates, to see the kit at a glance
    plates = sorted(glob.glob(os.path.join(OUT, "frames", "*.png")))
    cols = 5
    th = (W // 8, H // 8)
    sheet = Image.new("RGBA", (cols * th[0], ((len(plates) + cols - 1) // cols) * (th[1] + 18)), BG)
    d = ImageDraw.Draw(sheet)
    for i, p in enumerate(plates):
        x, y = (i % cols) * th[0], (i // cols) * (th[1] + 18)
        sheet.alpha_composite(Image.open(p).convert("RGBA").resize(th), (x, y))
        d.text((x + 4, y + th[1] + 3), os.path.basename(p)[:30], fill=(220, 210, 180, 255))
    save(sheet, "contact_sheet.png")
    print(f"promo kit: {len(plates)} plates and every sprite frame in {os.path.relpath(OUT, ROOT)}/")


if __name__ == "__main__":
    main()
