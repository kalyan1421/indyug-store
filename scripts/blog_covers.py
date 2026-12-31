"""Make a 1200×630 cover / share image for every blog post (public/blog/covers/<slug>.jpg).

Usage: python3 -I scripts/blog_covers.py [slug ...]   (no slugs = all)
Reads titles from content/blog/december-2026/*.md and the BATCHES folders (their `cover:` line names
the visual; photos are in that folder's scenes/) plus the three November posts below, lays each one out in
HTML with the real INDYUG bottle photos, and screenshots it with headless Chrome. No prices, no claims: just
the post title, the brand mark and the oil the post is about.
"""
import html, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
OUT = PUBLIC / "blog" / "covers"
BATCHES = ["new-year-2027", "january-2027", "ganuga-january-2027"]  # newer folders: each post names its own visual in `cover:`
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

MAIN = ["groundnut", "coconut", "mustard", "safflower", "sesame"]
TINT = {"groundnut": "#6f8a3a", "coconut": "#2f8b84", "mustard": "#8f4636", "safflower": "#d2702f", "sesame": "#b07a3c",
        "castor": "#5e544b", "niger": "#7d6a38", "flaxseed": "#9a6c3f", "kalonji": "#3f4436", "badam": "#a07b55"}
NOVEMBER = {
    "what-is-cold-pressed": ("What Does Cold Pressed Really Mean?", "lineup"),
    "rotate-the-seed": ("Rotate the Seed: A Simple Monthly Oil Plan for a Telugu Kitchen", "lineup"),
    "which-oil-for-deepam": ("Which Oil for the Deepam?", "oil:sesame"),
}
# Visual per post, by slug: oil:<name> (that bottle on its seeds), photo:<public path>, or lineup (the five bottles).
VISUAL = {
    "what-is-ganuga-oil": "lineup",
    "cold-pressed-groundnut-oil-guide": "oil:groundnut",
    "cold-pressed-oil-lb-nagar-visit": "photo:/img/founder_frame.jpg",
    "cold-pressed-sesame-oil-guide": "oil:sesame",
    "how-to-store-cold-pressed-oil": "photo:/img/pack_sizes_groundnut.jpg",
    "cold-pressed-vs-refined-oil": "lineup",
    "safflower-oil-kusuma-nune": "oil:safflower",
    "cold-pressed-oil-price-hyderabad": "lineup",
    "coconut-oil-turning-white-in-winter": "oil:coconut",
    "oil-delivery-dilsukhnagar-kothapet": "lineup",
    "mustard-oil-ava-nune-guide": "oil:mustard",
    "choosing-oil-pack-size": "photo:/img/pack_sizes_groundnut.jpg",
    "winter-cooking-telangana-oils": "lineup",
    "bulk-cold-pressed-oil-hyderabad": "photo:/img/bulk-kitchen.webp",
    "dhanurmasam-2026-deepam-kitchen": "oil:sesame",
    "cold-pressed-vs-wood-pressed": "lineup",
    "oil-delivery-vanasthalipuram-hayathnagar": "lineup",
    "deep-frying-in-cold-pressed-oil": "oil:groundnut",
    "mukkoti-ekadasi-pooja-lamp-oil": "oil:sesame",
    "white-label-cold-pressed-oil": "photo:/products/groundnut-oil-15l.webp",
    "christmas-baking-cold-pressed-oil": "oil:safflower",
    "sankranti-snacks-oil": "oil:groundnut",
    "oil-delivery-uppal-boduppal-nagole": "lineup",
    "telugu-christmas-lunch-oils": "lineup",
    "how-to-read-an-oil-label": "photo:/img/pack_sizes_groundnut.jpg",
    "niger-seed-oil-verri-nuvvula-nune": "photo:/products/niger-oil.webp",
    "best-oil-for-avakaya": "oil:mustard",
    "sankranti-bulk-oil-orders": "photo:/products/groundnut-oil-15l.webp",
    "flaxseed-kalonji-castor-badam-oils": "photo:/products/castor-oil.webp",
    "oil-calendar-2027": "lineup",
    "rotate-the-seed": "lineup",
}

def url(p):  # a file:// URL for a public asset, or for a photo kept beside the posts
    if p.startswith("content/"): return (ROOT / p).as_uri()
    return (PUBLIC / p.lstrip("/")).as_uri()

def right_panel(visual):
    kind, _, arg = visual.partition(":")
    if kind == "oil":
        return TINT[arg], f"""
      <img class="ing" src="{url(f'/hero/oils/{arg}-ing.webp')}">
      <div class="glow"></div>
      <img class="bottle" src="{url(f'/hero/oils/{arg}.webp')}">"""
    if kind == "photo":
        return "#b07a3c", f"""
      <div class="frame"><img src="{url(arg)}"></div>"""
    bottles = "".join(f'<img class="lb lb{i}" src="{url(f"/hero/oils/{o}.webp")}">' for i, o in enumerate(MAIN))
    return "#b07a3c", f"""
      <div class="glow"></div>
      <div class="lineup">{bottles}</div>"""

def page(title, visual):
    tint, panel = right_panel(visual)
    size = 58 if len(title) <= 48 else 52 if len(title) <= 64 else 46
    return f"""<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@500;800&display=block" rel="stylesheet">
<style>
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:1200px;height:630px;overflow:hidden}}
body{{font-family:'Alegreya Sans',sans-serif;background:#fbf6ec;color:#2b2626;display:grid;grid-template-columns:640px 560px}}
.left{{padding:54px 40px 46px 64px;display:flex;flex-direction:column;justify-content:space-between;position:relative}}
.left:before{{content:"";position:absolute;left:0;top:0;bottom:0;width:12px;background:{tint}}}
.mark{{height:62px;width:auto;align-self:flex-start}}
.eyebrow{{font-weight:800;font-size:19px;letter-spacing:.16em;text-transform:uppercase;color:#a96f06;margin-bottom:16px}}
h1{{font-weight:800;font-size:{size}px;line-height:1.06;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}}
.foot{{font-weight:500;font-size:22px;color:#5b5350;display:flex;gap:14px;align-items:center}}
.foot b{{color:#2b2626;font-weight:800}}
.dot{{width:6px;height:6px;border-radius:50%;background:#d99a1e}}
.right{{position:relative;overflow:hidden;background:radial-gradient(120% 90% at 50% 70%, color-mix(in srgb,{tint} 55%, #fff) 0%, {tint} 55%, color-mix(in srgb,{tint} 70%, #000) 100%)}}
.ing{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55;mix-blend-mode:multiply}}
.glow{{position:absolute;left:50%;bottom:-40px;width:520px;height:240px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(255,255,255,.55),transparent);}}
.bottle{{position:absolute;left:50%;bottom:22px;height:560px;transform:translateX(-50%);filter:drop-shadow(0 24px 26px rgba(0,0,0,.35))}}
.lineup{{position:absolute;left:0;right:0;bottom:26px;height:500px}}
.lb{{position:absolute;bottom:0;height:430px;filter:drop-shadow(0 18px 18px rgba(0,0,0,.33))}}
.lb0{{left:10px;height:380px}} .lb1{{left:108px;height:420px}} .lb2{{left:218px;height:470px;z-index:2}} .lb3{{left:330px;height:420px}} .lb4{{left:430px;height:380px}}
.frame{{position:absolute;inset:40px 46px;border-radius:22px;overflow:hidden;border:8px solid #fbf6ec;box-shadow:0 22px 40px rgba(0,0,0,.3)}}
.frame img{{width:100%;height:100%;object-fit:cover}}
</style></head><body>
<div class="left">
  <img class="mark" src="{url('/brand/indyug-mark.png')}">
  <div><p class="eyebrow">INDYUG blog</p><h1>{html.escape(title)}</h1></div>
  <p class="foot"><b>indyug.in</b><span class="dot"></span>Slow cold pressed in L.B. Nagar, Hyderabad</p>
</div>
<div class="right">{panel}
</div></body></html>"""

def front(text):
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    meta = dict(l.split(":", 1) for l in m.group(1).splitlines() if ":" in l)
    clean = lambda v: v.strip().strip('"').strip("'")
    return {k.strip(): clean(v) for k, v in meta.items()}

def posts():
    out = {s: v for s, v in NOVEMBER.items()}
    for f in sorted((ROOT / "content/blog/december-2026").glob("[0-9][0-9]-*.md")):
        meta = front(f.read_text())
        out[meta["slug"]] = (meta["title"], VISUAL[meta["slug"]])
    for name in BATCHES:
        for f in sorted((ROOT / "content/blog" / name).glob("[0-9][0-9]-*.md")):
            meta = front(f.read_text())
            kind, _, arg = meta["cover"].partition(":")
            out[meta["slug"]] = (meta["title"], f"photo:content/blog/{name}/scenes/{arg}.jpg" if kind == "photo" else meta["cover"])
    return out

def render(slug, title, visual, tmp):
    src = pathlib.Path(tmp) / f"{slug}.html"
    png = pathlib.Path(tmp) / f"{slug}.png"
    src.write_text(page(title, visual))
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    "--allow-file-access-from-files", "--virtual-time-budget=4000", "--window-size=1200,630",
                    f"--screenshot={png}", src.as_uri()], check=True, capture_output=True)
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "82", str(png), "--out", str(OUT / f"{slug}.jpg")],
                   check=True, capture_output=True)

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    want = set(sys.argv[1:])
    with tempfile.TemporaryDirectory() as tmp:
        for slug, (title, visual) in posts().items():
            if want and slug not in want: continue
            render(slug, title, visual, tmp)
            print(f"/blog/covers/{slug}.jpg  ({visual})")
