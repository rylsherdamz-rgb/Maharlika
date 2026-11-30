"""Undo byte-only churn after regenerating art.

generate_assets.py rewrites every PNG; the pixels come out the same but the
encoded bytes can differ, so git sees hundreds of "changed" files. Run this
after the generator: every modified PNG whose pixels match HEAD is restored,
leaving only the art that really changed.

    python3 tools/generate_assets.py && python3 tools/restore_identical.py
"""
import io
import subprocess

from PIL import Image, ImageChops


def changed_pngs():
    out = subprocess.check_output(["git", "diff", "--name-only", "--", "*.png"], text=True)
    return [p for p in out.splitlines() if p]


def same_pixels(path):
    try:
        old = Image.open(io.BytesIO(subprocess.check_output(["git", "show", f"HEAD:{path}"]))).convert("RGBA")
    except subprocess.CalledProcessError:
        return False
    new = Image.open(path).convert("RGBA")
    return old.size == new.size and ImageChops.difference(old, new).getbbox() is None


def main():
    same = [p for p in changed_pngs() if same_pixels(p)]
    for i in range(0, len(same), 200):
        subprocess.check_call(["git", "checkout", "--", *same[i:i + 200]])
    print(f"restored {len(same)} byte-only changes")


if __name__ == "__main__":
    main()
