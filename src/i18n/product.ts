// Product page text (oils/[slug]). Telugu is a draft awaiting native review.

import type { Product } from "@/lib/types";

// Page titles, FAQs and alt text use each oil's own method from the catalogue. Mustard oil is "Slow pressed":
// FSSAI allows "cold pressed" on mustard oil only with a lab result of at least 0.20% AITC.
const COLD_TE = "కోల్డ్ ప్రెస్డ్";
/** "Cold pressed (wooden press)" → "Cold pressed". */
const pressed = (method: string) => (method || "Cold pressed").split(" (")[0];
/** An oil added in admin has only an English method, so Telugu pages fall back to "cold pressed" unless it is slow pressed. */
const pressedTe = (method: string) => (/[\u0C00-\u0C7F]/.test(method) ? method : /slow pressed/i.test(method) ? "నెమ్మదిగా ఆడించిన" : COLD_TE);

const en = {
  crumbs: { home: "Home", shop: "Shop" },
  meta: {
    title: (p: Product) => (p.use === "other" ? `${p.name} | INDYUG` : `${pressed(p.method).replace(/\b[a-z]/g, (c) => c.toUpperCase())} ${p.name}${p.nameRoman ? ` (${p.nameRoman})` : ""} | INDYUG`),
    description: (p: Product, first: string, last: string) =>
      [
        p.method ? `${p.name} ${p.method.toLowerCase()} in Hyderabad.` : `${p.name} from INDYUG, Hyderabad.`,
        p.uses.length >= 2 ? `${p.uses[0]}, ${p.uses[1].toLowerCase()}.` : p.blurb,
        `Packs ${first}–${last}. Delivered across Hyderabad; COD & UPI.`,
      ].join(" "),
  },
  faqs: (p: Product) => {
    const heatSafe = p.use === "cooking" || p.use === "both";
    if (p.use === "other")
      return [{ q: "Do you deliver to my area?", a: "Our own team delivers across Hyderabad: same day around L.B. Nagar, next day elsewhere. Check your pincode on this page or at checkout." }];
    return [
      {
        q: `Is INDYUG ${p.name.toLowerCase()} ${pressed(p.method).toLowerCase()}?`,
        a: `Yes. It is ${p.method.toLowerCase()} at our unit in L.B. Nagar, Hyderabad, with no added heat, no solvent and no refining.`,
      },
      { q: "How should I store it?", a: "Keep the bottle closed, away from sunlight and away from the stove. Use within 6 to 9 months of the pressing date." },
      { q: p.use !== "care" ? "Can I fry with it?" : "Can I cook with it?", a: heatSafe ? (p.note ?? "") : `No. ${p.note ?? ""}` },
      { q: "Do you deliver to my area?", a: "Our own team delivers across Hyderabad: same day around L.B. Nagar, next day elsewhere. Check your pincode on this page or at checkout." },
    ];
  },
  benefits: {
    eyebrow: (name: string) => `Why ${name.toLowerCase()}`,
    title: (name: string) => `Benefits of ${name.toLowerCase()}`,
    inside: "What's in it",
    note: (name: string) =>
      `Typical values for ${name.toLowerCase()}, not a lab test of this batch. Traditional uses are shared as families practise them at home, not as medical advice.`,
  },
  kitchen: {
    label: (name: string) => `Using ${name.toLowerCase()}`,
    useFor: "Use it for",
    expect: "What to expect",
    smell: "Smell",
    smellText: (seed: string) => `It smells of ${seed.toLowerCase()}. That is how you know it wasn't refined.`,
    sediment: "Sediment",
    sedimentText: "A little settling at the bottom is normal and comes from the press.",
    colour: "Colour",
    colourText: "Changes slightly from batch to batch, because nothing is bleached.",
    damage: "Damage",
    damageText: "Leaking or broken on arrival? Send a photo on WhatsApp and we replace it.",
  },
  press: {
    title: "How it's pressed",
    text: (seed: string) =>
      `${seed} seeds are cleaned and pressed slowly at our unit in Bairamalguda, L.B. Nagar. The oil rests, goes through a cloth filter and is bottled. It is not bleached, deodorised or mixed with any other oil, so its colour and smell can change slightly from batch to batch.`,
    process: "The whole process",
    batch: "Batch",
    pressedOn: "Pressed on",
    size: "Batch size",
    method: "Method",
    pressedAt: "Pressed at",
    place: "Bairamalguda, L.B. Nagar",
    refined: "Refined",
    never: "Never",
    trace: "Trace this batch",
  },
  reviews: {
    label: "Reviews and questions",
    title: "Reviews",
    outOf: (n: number) => `${n} out of 5 stars`,
    none: "No reviews for this oil yet.",
    noneSub: "Bought it? Tell your neighbours how it cooks.",
    questions: "Questions",
    form: {
      open: "Write a review",
      name: "Your name",
      area: "Area (optional)",
      areaHint: "Kothapet",
      rating: "Rating",
      stars: (n: number) => `${n} stars`,
      text: "Your review",
      textHint: "How did it smell, taste, cook?",
      rules: "We read every review before it appears. Please write about taste, smell and cooking; we can't show health or medical claims.",
      sending: "Sending…",
      send: "Send review",
    },
    msg: {
      thanks: "Thanks.",
      missing: "Please add your name and a few words about the oil.",
      rating: "Please pick a rating.",
      health: "Please write about taste, smell and cooking. We can't publish health or medical claims under food rules.",
      notLive: "Reviews open when the store goes live. Please WhatsApp us your feedback for now.",
      noOil: "We couldn't find this oil.",
      failed: "Something went wrong. Please try again or WhatsApp us.",
      done: "Thank you. We read every review before it appears.",
    },
  },
  rotate: { title: "Rotate it with", why: "Why rotate oils" },
  main: {
    packLabel: (name: string) => `INDYUG ${name.toLowerCase()} pack`,
    alt: (method: string, name: string, size: string) => `INDYUG ${method ? `${pressed(method).toLowerCase()} ` : ""}${name.toLowerCase()}, ${size}`,
    stampLabel: (date: string, code: string) => `Pressed on ${date}, batch ${code}. Trace this batch`,
    pressedOn: "Pressed on",
    save: (amount: string) => `Save ${amount}`,
    packSize: "Pack size",
    best: "Best value",
    soldOut: "Sold out",
    quantity: "Quantity",
    less: "One less",
    more: "One more",
    add: "Add to basket",
    addShort: "Add",
    bundle: (n: number, pct: number) => `Buy ${n}, save ${pct}%`,
    whatsapp: "Or order on WhatsApp",
    waText: (qty: number, name: string, size: string) => `Hi INDYUG, I'd like ${qty} × ${name} ${size}`,
    assure: ["Pressed below 50 °C, never refined", "Same-day in L.B. Nagar", "Cash on delivery or UPI", "FSSAI licensed"],
    lookCloser: "Look closer",
    galleryTitle: "More about this oil",
    galleryPrev: "Previous image",
    galleryNext: "Next image",
    seedAlt: (seed: string) => `${seed} seeds`,
    seed: "The seed",
    tub: "Show the 5 L tub",
    sizesAlt: "INDYUG groundnut oil bottles in three sizes",
    sizes: "Three bottle sizes",
  },
};

const te: typeof en = {
  crumbs: { home: "హోమ్", shop: "షాప్" },
  meta: {
    title: (p: Product) => (p.use === "other" ? `${p.nameTe || p.name} | INDYUG` : `${pressedTe(p.method)} ${p.nameTe} (${p.name}) | INDYUG`),
    description: (p: Product, first: string, last: string) =>
      [
        p.use === "other" ? `INDYUG ${p.nameTe || p.name}, హైదరాబాద్.` : `హైదరాబాద్‌లో ఆడించిన ${p.nameTe}.`,
        p.uses.length >= 2 ? `${p.uses[0]}, ${p.uses[1]}.` : p.blurb,
        `${first} నుంచి ${last} ప్యాక్‌లు. హైదరాబాద్ అంతటా డెలివరీ; క్యాష్ ఆన్ డెలివరీ & UPI.`,
      ].join(" "),
  },
  faqs: (p: Product) => {
    const heatSafe = p.use === "cooking" || p.use === "both";
    if (p.use === "other")
      return [{ q: "మా ఏరియాకి డెలివరీ ఉందా?", a: "హైదరాబాద్ అంతటా మా సొంత సిబ్బందే డెలివరీ చేస్తారు: ఎల్.బి. నగర్ చుట్టుపక్కల అదే రోజు, మిగతా చోట్ల మరుసటి రోజు. ఈ పేజీలో లేదా చెక్‌అవుట్‌లో మీ పిన్‌కోడ్ చెక్ చేసుకోండి." }];
    return [
      {
        q: `INDYUG ${p.nameTe} ${pressedTe(p.method)} నూనేనా?`,
        a: "అవును. హైదరాబాద్, ఎల్.బి. నగర్‌లోని మా యూనిట్‌లో వేడి, ద్రావకాలు, రిఫైనింగ్ లేకుండా ఆడిస్తాం.",
      },
      { q: "ఎలా నిల్వ చేయాలి?", a: "సీసా మూత పెట్టి, ఎండ తగలకుండా, పొయ్యికి దూరంగా ఉంచండి. ఆడించిన తేదీ నుంచి 6 నుంచి 9 నెలల్లో వాడేయండి." },
      { q: p.use !== "care" ? "దీనితో వేయించవచ్చా?" : "దీనితో వంట చేయవచ్చా?", a: heatSafe ? (p.note ?? "") : `లేదు. ${p.note ?? ""}` },
      { q: "మా ఏరియాకి డెలివరీ ఉందా?", a: "హైదరాబాద్ అంతటా మా సొంత సిబ్బందే డెలివరీ చేస్తారు: ఎల్.బి. నగర్ చుట్టుపక్కల అదే రోజు, మిగతా చోట్ల మరుసటి రోజు. ఈ పేజీలో లేదా చెక్‌అవుట్‌లో మీ పిన్‌కోడ్ చెక్ చేసుకోండి." },
    ];
  },
  benefits: {
    eyebrow: () => "ఎందుకు ఈ నూనె",
    title: (name: string) => `${name} ప్రయోజనాలు`,
    inside: "ఇందులో ఏముంది",
    note: (name: string) =>
      `${name}కు సాధారణంగా ఉండే విలువలు ఇవి; ఈ బ్యాచ్‌ని ల్యాబ్‌లో పరీక్షించినవి కావు. సంప్రదాయ వాడకాలు కుటుంబాలు ఇంట్లో పాటించే విధంగా చెప్పినవి, వైద్య సలహా కాదు.`,
  },
  kitchen: {
    label: (name: string) => `${name} వాడకం`,
    useFor: "దేనికి వాడాలి",
    expect: "ఏమి ఆశించవచ్చు",
    smell: "వాసన",
    smellText: (seed: string) => `దీనికి ${seed} వాసన వస్తుంది. రిఫైన్ చేయలేదని చెప్పేది అదే.`,
    sediment: "అడుగున మడ్డి",
    sedimentText: "అడుగున కొంచెం మడ్డి పేరుకోవడం సహజం; అది గానుగ నుంచే వస్తుంది.",
    colour: "రంగు",
    colourText: "బ్లీచ్ చేయనందువల్ల బ్యాచ్ బ్యాచ్‌కీ రంగు కొంచెం మారుతుంది.",
    damage: "పాడైతే",
    damageText: "వచ్చేసరికి కారుతుందా, పగిలిందా? వాట్సాప్‌లో ఫోటో పంపండి, మార్చి ఇస్తాం.",
  },
  press: {
    title: "ఎలా ఆడిస్తాం",
    text: (seed: string) =>
      `${seed} గింజలను శుభ్రం చేసి, బైరామల్‌గూడ, ఎల్.బి. నగర్‌లోని మా యూనిట్‌లో నెమ్మదిగా ఆడిస్తాం. నూనెను కాసేపు నిలవనిచ్చి, గుడ్డతో వడకట్టి, సీసాల్లో నింపుతాం. బ్లీచ్, డీఓడరైజ్ చేయం, వేరే నూనె కలపం; అందుకే బ్యాచ్ బ్యాచ్‌కీ రంగు, వాసన కొంచెం మారవచ్చు.`,
    process: "పూర్తి ప్రక్రియ",
    batch: "బ్యాచ్",
    pressedOn: "ఆడించిన తేదీ",
    size: "బ్యాచ్ పరిమాణం",
    method: "పద్ధతి",
    pressedAt: "ఆడించిన చోటు",
    place: "బైరామల్‌గూడ, ఎల్.బి. నగర్",
    refined: "రిఫైన్ చేశారా",
    never: "ఎప్పుడూ చేయం",
    trace: "ఈ బ్యాచ్‌ని ట్రేస్ చేయండి",
  },
  reviews: {
    label: "రివ్యూలు, ప్రశ్నలు",
    title: "రివ్యూలు",
    outOf: (n: number) => `5కి ${n} నక్షత్రాలు`,
    none: "ఈ నూనెకు ఇంకా రివ్యూలు లేవు.",
    noneSub: "కొన్నారా? వంటలో ఎలా ఉందో మీ ఇరుగుపొరుగువారికి చెప్పండి.",
    questions: "ప్రశ్నలు",
    form: {
      open: "రివ్యూ రాయండి",
      name: "మీ పేరు",
      area: "ఏరియా (ఐచ్ఛికం)",
      areaHint: "కొత్తపేట",
      rating: "రేటింగ్",
      stars: (n: number) => `${n} నక్షత్రాలు`,
      text: "మీ రివ్యూ",
      textHint: "వాసన, రుచి, వంటలో ఎలా ఉంది?",
      rules: "ప్రతి రివ్యూని ప్రచురించే ముందు చదువుతాం. రుచి, వాసన, వంట గురించి రాయండి; ఆరోగ్య లేదా వైద్యపరమైన వాదనలు చూపించలేం.",
      sending: "పంపుతున్నాం…",
      send: "రివ్యూ పంపండి",
    },
    msg: {
      thanks: "ధన్యవాదాలు.",
      missing: "దయచేసి మీ పేరు, నూనె గురించి కొన్ని మాటలు రాయండి.",
      rating: "దయచేసి రేటింగ్ ఎంచుకోండి.",
      health: "దయచేసి రుచి, వాసన, వంట గురించి రాయండి. ఆహార నిబంధనల ప్రకారం ఆరోగ్య లేదా వైద్యపరమైన వాదనలు ప్రచురించలేం.",
      notLive: "స్టోర్ లైవ్‌లోకి వచ్చాక రివ్యూలు మొదలవుతాయి. ప్రస్తుతానికి మీ అభిప్రాయం వాట్సాప్‌లో పంపండి.",
      noOil: "ఈ నూనె కనిపించలేదు.",
      failed: "ఏదో పొరపాటు జరిగింది. మళ్లీ ప్రయత్నించండి లేదా వాట్సాప్ చేయండి.",
      done: "ధన్యవాదాలు. ప్రతి రివ్యూని ప్రచురించే ముందు చదువుతాం.",
    },
  },
  rotate: { title: "దీనితో మార్చి మార్చి వాడండి", why: "నూనెలు ఎందుకు మార్చాలి" },
  main: {
    packLabel: (name: string) => `INDYUG ${name} ప్యాక్`,
    alt: (method: string, name: string, size: string) => `INDYUG ${method ? `${pressedTe(method)} ` : ""}${name}, ${size}`,
    stampLabel: (date: string, code: string) => `${date}న ఆడించినది, బ్యాచ్ ${code}. ఈ బ్యాచ్‌ని ట్రేస్ చేయండి`,
    pressedOn: "ఆడించినది",
    save: (amount: string) => `${amount} ఆదా`,
    packSize: "ప్యాక్ సైజు",
    best: "మంచి విలువ",
    soldOut: "అయిపోయింది",
    quantity: "సంఖ్య",
    less: "ఒకటి తగ్గించు",
    more: "ఒకటి పెంచు",
    add: "బాస్కెట్‌లో వేయండి",
    addShort: "వేయండి",
    bundle: (n: number, pct: number) => `${n} కొంటే ${pct}% ఆదా`,
    whatsapp: "లేదా వాట్సాప్‌లో ఆర్డర్ చేయండి",
    waText: (qty: number, name: string, size: string) => `నమస్తే INDYUG, నాకు ${qty} × ${name} ${size} కావాలి`,
    assure: ["50 °C కంటే తక్కువలో ఆడించినది, రిఫైన్ చేయనిది", "ఎల్.బి. నగర్‌లో అదే రోజు డెలివరీ", "క్యాష్ ఆన్ డెలివరీ లేదా UPI", "FSSAI లైసెన్స్"],
    lookCloser: "దగ్గరగా చూడండి",
    galleryTitle: "ఈ నూనె గురించి మరింత",
    galleryPrev: "ముందు చిత్రం",
    galleryNext: "తర్వాతి చిత్రం",
    seedAlt: (seed: string) => `${seed} గింజలు`,
    seed: "గింజ",
    tub: "5 L డబ్బా చూపించు",
    sizesAlt: "మూడు సైజుల్లో INDYUG వేరుశెనగ నూనె సీసాలు",
    sizes: "మూడు సీసా సైజులు",
  },
};

export const product = { en, te };
