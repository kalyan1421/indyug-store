"""Pack pictures for the product page: each pack on a clear square, centred on the bottle, with a soft shadow.

    mkdir -p /tmp/packs/png /tmp/packs/masks
    for f in public/products/*-oil*.webp; do sips -s format png "$f" --out /tmp/packs/png/; done
    swift scripts/lift_packs.swift /tmp/packs/masks /tmp/packs/png/*.png
    python scripts/make_packs.py /tmp/packs/masks

Reads public/products/<name>.webp and its mask, writes public/products/pack/<name>.webp (1200 px square). Every pack
stands on the same line and bottles are centred on their cap, not on the bowl or coconut beside them, so the picture
does not jump when the shopper changes size or oil. The 5 L tubs are white plastic on white, so their edge cannot be
cut cleanly: they are written on pure white instead, and the page multiplies them into the arch behind. Give a replaced picture a new name: resized copies are cached for a week by file name.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent / "public" / "products"
OUT = ROOT / "pack"
SIDE, BASE = 1200, 1140  # canvas, and the line the packs stand on
MAX_H, MAX_W = 1080, 800  # tallest bottle, widest tub or tin


def props(rgb: np.ndarray, pack: np.ndarray) -> np.ndarray:
    """The coconut, flowers or seeds beside the pack, where the mask left them out: strongly coloured, and touching it."""
    strong = (rgb.max(2) - rgb.min(2) > 70) | (rgb.max(2) < 150)
    solid = ndimage.binary_closing(np.pad(strong | (pack > 0.5), 20), iterations=9)[20:-20, 20:-20]
    solid = ndimage.binary_opening(ndimage.binary_fill_holes(solid), iterations=3)
    parts, _ = ndimage.label(solid)
    keep = np.isin(parts, np.unique(parts[(pack > 0.5) & (parts > 0)]))
    return ndimage.gaussian_filter(ndimage.binary_erosion(keep, iterations=1).astype(float), 0.9)


def tub(photo: Path, mask: Path) -> Image.Image:
    """The studio photo with everything well away from the tub taken to pure white, on the same square as the bottles."""
    rgb = np.asarray(Image.open(photo).convert("RGB")).astype(float)
    solid = np.asarray(Image.open(mask).convert("L").resize(rgb.shape[1::-1], Image.LANCZOS)) > 128
    near = ndimage.distance_transform_edt(~solid)
    w = np.clip(1 - (near - 14) / 46, 0, 1)
    # a coconut cut off by the photo's own edge fades out instead of ending in a straight line
    side = np.arange(rgb.shape[1])
    w = (w * np.clip(np.minimum(side, side[::-1]) / 60, 0, 1))[..., None]
    rgb = np.clip((rgb - 8) * 255 / 240, 0, 255) * w + 255 * (1 - w)  # the studio's near-white becomes white
    rows, cols = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
    scale = min(MAX_H / (rows[-1] - rows[0]), MAX_W / (cols[-1] - cols[0]))
    big = Image.fromarray(rgb.astype(np.uint8)).resize((round(rgb.shape[1] * scale), round(rgb.shape[0] * scale)), Image.LANCZOS)
    out = Image.new("RGB", (SIDE, SIDE), "white")
    out.paste(big, (round(SIDE / 2 - (cols[0] + cols[-1]) / 2 * scale), round(BASE - rows[-1] * scale)))
    return out


def lift(photo: Path, mask: Path, bottle: bool) -> Image.Image:
    rgb = np.asarray(Image.open(photo).convert("RGB")).astype(float)
    a = np.asarray(Image.open(mask).convert("L").resize(rgb.shape[1::-1], Image.LANCZOS)).astype(float) / 255
    a = np.clip((a - 0.12) / 0.8, 0, 1)  # trim the pale fringe
    if bottle:  # not the tins: closing the gaps would fill in their handles
        a = np.maximum(a, props(rgb, a))
    # the photo's edge pixels are part white studio: take the white back out so no halo shows on a dark colour
    e = np.clip(a, 0.35, 1)[..., None]
    rgb = np.where(a[..., None] < 1, np.clip((rgb - (1 - e) * 250) / e, 0, 255), rgb)
    return Image.fromarray(np.dstack([rgb, a * 255]).round().astype(np.uint8), "RGBA")


def compose(pack: Image.Image, bottle: bool) -> Image.Image:
    solid = np.asarray(pack.getchannel("A")) > 128
    rows, cols = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
    top, bottom, left, right = rows[0], rows[-1] + 1, cols[0], cols[-1] + 1
    cap = np.where(solid[top : top + (bottom - top) // 25].any(0))[0]
    axis = (cap[0] + cap[-1] + 1) / 2 if bottle else (left + right) / 2
    scale = MAX_H / (bottom - top) if bottle else min(MAX_H / (bottom - top), MAX_W / (right - left))
    size = (round(pack.width * scale), round(pack.height * scale))
    x, y = round(SIDE / 2 - axis * scale), round(BASE - bottom * scale)
    # premultiply for the resize, so clear pixels don't bleed their colour into the edge
    big = pack.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")
    out = Image.new("RGBA", (SIDE, SIDE), (0, 0, 0, 0))
    foot = np.where(solid[bottom - (bottom - top) // 14 : bottom].any(0))[0]
    x0, x1 = x + foot[0] * scale, x + foot[-1] * scale
    for grow, tall, blur, strength in ((26, 26, 22, 95), (-10, 9, 7, 120)):
        shade = Image.new("L", (SIDE, SIDE), 0)
        ImageDraw.Draw(shade).ellipse((x0 - grow, BASE - 8 - tall, x1 + grow, BASE - 8 + tall), fill=strength)
        layer = Image.new("RGBA", (SIDE, SIDE), (18, 13, 9, 0))
        layer.putalpha(shade.filter(ImageFilter.GaussianBlur(blur)))
        out = Image.alpha_composite(out, layer)
    top_layer = Image.new("RGBA", (SIDE, SIDE), (0, 0, 0, 0))
    top_layer.paste(big, (x, y))
    return Image.alpha_composite(out, top_layer)


def main() -> None:
    masks = Path(sys.argv[1])
    only = sys.argv[2:]  # optional names, to redo a few
    OUT.mkdir(exist_ok=True)
    for photo in sorted(ROOT.glob("*-oil*.webp")):
        if photo.name.endswith("-sm.webp") or (only and photo.stem not in only):
            continue
        mask = masks / f"{photo.stem}.png"
        if photo.stem.endswith("-5l"):
            pack = tub(photo, mask)
        else:
            bottle = not photo.stem.endswith("-15l")
            pack = compose(lift(photo, mask, bottle), bottle)
        pack.save(OUT / photo.name, "WEBP", quality=88, method=4)
        print("wrote", photo.name, (OUT / photo.name).stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
