"""Cut the white studio background out of each product photo, for the bottle that floats into the basket.

    python scripts/make_cutouts.py

Reads public/products/*-sm.webp (white background), writes public/products/cut/<name>.webp: transparent
background, trimmed to the bottle, 240 px tall. Also cuts the full-size photos into public/products/hero/<name>.webp,
1100 px tall, for the product page hero, where the pack stands over the label colour. Only near-white pixels connected to the image edge are
removed, so white highlights inside the glass stay. The 5 L tubs are skipped: their white plastic is the
same white as the background, so the site floats them in a tinted frame instead. Re-run after adding or
replacing a product photo.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent / "public" / "products"
OUT = ROOT / "cut"
HEIGHT = 240
HERO = ROOT / "hero"
HERO_HEIGHT = 1100
WHITE = 236  # every channel above this counts as background


def cut(src: Path, height: int = HEIGHT) -> Image.Image:
    rgb = Image.open(src).convert("RGB")
    px = np.asarray(rgb)
    # copy: an image made from a numpy array is read-only, and floodfill would silently do nothing
    mask = Image.fromarray(np.where(px.min(axis=2) > WHITE, 255, 0).astype(np.uint8)).copy()
    # flood the near-white region from every edge pixel; whatever it reaches is background
    w, h = mask.size
    for x in range(0, w, 4):
        for y in (0, h - 1):
            if mask.getpixel((x, y)) == 255:
                ImageDraw.floodfill(mask, (x, y), 128)
    for y in range(0, h, 4):
        for x in (0, w - 1):
            if mask.getpixel((x, y)) == 255:
                ImageDraw.floodfill(mask, (x, y), 128)
    alpha = Image.fromarray(np.where(np.asarray(mask) == 128, 0, 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))  # soften the edge
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    out = out.crop(alpha.getbbox())
    return out.resize((round(out.width * height / out.height), height), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(exist_ok=True)
    for src in sorted(ROOT.glob("*-sm.webp")):
        if src.name.endswith("-5l-sm.webp"):
            continue
        name = src.name.replace("-sm.webp", ".webp")
        cut(src).save(OUT / name, "WEBP", quality=85, method=6)
        print("wrote", (OUT / name).relative_to(ROOT.parent.parent))
    HERO.mkdir(exist_ok=True)
    for src in sorted(ROOT.glob("*.webp")):
        if src.name.endswith("-sm.webp") or "-5l" in src.name:
            continue
        cut(src, HERO_HEIGHT).save(HERO / src.name, "WEBP", quality=86, method=6)
        print("wrote", (HERO / src.name).relative_to(ROOT.parent.parent))


if __name__ == "__main__":
    main()
