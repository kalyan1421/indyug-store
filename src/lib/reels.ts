// Reels shown on the home page, left to right; the strip opens on the middle one. Each one is already live on Instagram: `ig` is its
// post link, and `src`/`poster` are a 720p web copy in public/reels so the strip can autoplay the
// middle reel (Instagram's own embed cannot autoplay or be controlled).
//
// To add a reel after it is posted on Instagram:
//   1. ffmpeg -i reel.mp4 -vf "scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2" \
//        -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 96k public/reels/<slug>.mp4
//   2. ffmpeg -ss 2 -i public/reels/<slug>.mp4 -frames:v 1 -q:v 4 public/reels/<slug>.jpg
//   3. Add an entry to REELS with the Instagram link (the middle entry is seen first).
// Trim the web copy (-t) before anything that goes out of date here: "tomorrow, 7:30 PM" teasers,
// festival dates, and end cards listing packs the oil pages don't sell.
// Only reels without disease claims go here (FSSAI 2018 advertising rules), and none that call
// mustard oil "cold pressed": it is slow pressed.

export type Reel = {
  slug: string;
  ig: string;
  src: string;
  poster: string;
  title: { en: string; te: string };
  seconds: number;
};

export const REELS: Reel[] = [
  {
    slug: "only-sesame",
    ig: "https://www.instagram.com/reel/Dg2eW4KgZhR/",
    src: "/reels/only-sesame.mp4",
    poster: "/reels/only-sesame.jpg",
    title: { en: "Only sesame, nothing else", te: "నువ్వుల నూనె: దీపానికి, వంటకు" },
    seconds: 9,
  },
  {
    slug: "layer-at-the-bottom",
    ig: "https://www.instagram.com/reel/DhIf_KzBlQN/",
    src: "/reels/layer-at-the-bottom.mp4",
    poster: "/reels/layer-at-the-bottom.jpg",
    title: { en: "A layer at the bottom of your oil? Don't throw it", te: "బాటిల్ అడుగున layer ఉందా? పారేయకండి" },
    seconds: 24,
  },
  {
    slug: "one-meal-five-oils",
    ig: "https://www.instagram.com/reel/DhX8yG5zb_w/",
    src: "/reels/one-meal-five-oils.mp4",
    poster: "/reels/one-meal-five-oils.jpg",
    title: { en: "One meal, five oils", te: "ఒక్క భోజనం, ఐదు నూనెలు" },
    seconds: 22,
  },
  {
    slug: "frying-oil-3-signs",
    ig: "https://www.instagram.com/reel/DhF7JIvoI3T/",
    src: "/reels/frying-oil-3-signs.mp4",
    poster: "/reels/frying-oil-3-signs.jpg",
    title: { en: "3 signs your frying oil is done", te: "వేయించిన నూనె పని అయిపోయిందని 3 గుర్తులు" },
    seconds: 25,
  },
  {
    slug: "coconut-turns-white",
    ig: "https://www.instagram.com/reel/DgxUshbN6S0/",
    src: "/reels/coconut-turns-white.mp4",
    poster: "/reels/coconut-turns-white.jpg",
    title: { en: "Coconut oil turned white? That's winter", te: "చలికి గడ్డ కట్టడం సహజం" },
    seconds: 9,
  },
];
