"""Catalogue, delivery and site facts for the INDYUG storefront.

Everything marked CONFIRM is a placeholder until Satish signs it off:
prices, pack sizes per oil, pincodes, delivery fees, UPI ID and address.
"""

SITE = {
    "name": "INDYUG Cold Pressed Oils",
    "legal": "Sri Vyshnavi Enterprises",
    "tagline": "100% Desi. 100% Pure.",
    "phone": "91213 75668",
    "phone_e164": "+919121375668",
    "phone2": "70885 95959",
    "whatsapp": "919121375668",
    "fssai": "13621015000621",
    "address": "Bairamalguda, L.B. Nagar, Hyderabad, Telangana",  # CONFIRM street + PIN from GST/FSSAI
    "hours": "Mon–Sat 9:30 am – 8:30 pm · Sun 9:30 am – 1:30 pm",  # from Google listing, CONFIRM
    "upi_id": "PREVIEW-ONLY",  # CONFIRM merchant UPI ID; invalid on purpose so no real payment can go through
    "instagram": "https://www.instagram.com/indyugcoldpressedoils/",
    "facebook": "https://www.facebook.com/Indyug",
    "founded": "2021",
    "domain": "https://indyugoils.com",  # CONFIRM final domain
}

# Size code -> (label, litres)
SIZES = {
    "50ml": ("50 ml", 0.05),
    "500ml": ("500 ml", 0.5),
    "1l": ("1 L", 1),
    "5l": ("5 L", 5),
    "15l": ("15 L", 15),
}
# Smaller packs cost more per litre (bottle + filling); bulk costs less.
SIZE_FACTOR = {"50ml": 1.6, "500ml": 1.08, "1l": 1.0, "5l": 0.95, "15l": 0.92}


def price(per_litre, size):
    raw = per_litre * SIZES[size][1] * SIZE_FACTOR[size]
    return int(round(raw / 5.0) * 5)


# MRP in rupees from the final price list (Kalyan + Satish, 5 Dec 2026). A pack with no MRP here is not sold
# on the site until it is priced in the admin. Selling price = the Special Price where one is set (1 L packs),
# else MRP less DISCOUNT_PCT, rounded down, until Satish gives special prices for the other packs.
DISCOUNT_PCT = 10
SPECIAL = {
    "groundnut-oil": {"1l": 380},
    "coconut-oil": {"1l": 800},
    "mustard-oil": {"1l": 450},
    "safflower-oil": {"1l": 460},
    "sesame-oil": {"1l": 580},
}
MRP = {
    "groundnut-oil": {"500ml": 249, "1l": 489, "5l": 2449},
    "sesame-oil": {"500ml": 399, "1l": 799, "5l": 3999},
    "safflower-oil": {"500ml": 299, "1l": 589, "5l": 2949},
    "mustard-oil": {"500ml": 329, "1l": 649, "5l": 3249},
    "coconut-oil": {"500ml": 499, "1l": 999, "5l": 4999},
    "castor-oil": {"500ml": 529, "1l": 999},
}


def offer(mrp, slug=None, size=None):
    special = SPECIAL.get(slug, {}).get(size)
    return special if special is not None else mrp * (100 - DISCOUNT_PCT) // 100


# Kalyan, 4 Dec 2026: every oil comes in these five packs; there is no 200 ml pack.
ALL_SIZES = ["50ml", "500ml", "1l", "5l", "15l"]

# slug, name, telugu, telugu_roman, method, use, per_litre (SAMPLE), sizes, colour, photo, seed, blurb, uses, notes
# Hero order (Kalyan, 5 Dec 2026): Groundnut, Coconut, Mustard, Safflower, Sesame; then Castor; then "Coming soon".
OILS = [
    dict(slug="groundnut-oil", key="groundnut", name="Groundnut Oil", te="వేరుశెనగ నూనె", roman="Palli nune",
         method="Cold pressed", use="cooking", per_litre=380, sizes=ALL_SIZES,
         colour="#6f8a3a", photo="groundnut.webp", tub="groundnut-5l.webp",
         blurb="The everyday oil of a Telugu kitchen. Nutty, golden, and pressed slowly so it still smells of groundnuts.",
         uses=["Tadka for dal and sambar", "Curries and fry", "Pesarattu and dosa", "Deep frying for snacks"],
         note="High smoke point among cold pressed oils, so it suits everyday frying."),
    dict(slug="coconut-oil", key="coconut", name="Coconut Oil", te="కొబ్బరి నూనె", roman="Kobbari nune",
         method="Cold pressed", use="both", per_litre=560, sizes=ALL_SIZES,
         colour="#2f8b84", photo="coconut.webp", tub="coconut-5l.webp",
         blurb="Pressed from matured copra. For Kerala-style cooking, and the hair oiling ritual every grandmother swears by.",
         uses=["Coastal curries", "Sweets and laddus", "Hair oiling", "Skin care"],
         note="Turns solid below about 24 °C. Warm the bottle in water to melt it."),
    dict(slug="mustard-oil", key="mustard", name="Mustard Oil", te="ఆవ నూనె", roman="Aava nune",
         method="Cold pressed", use="cooking", per_litre=360, sizes=ALL_SIZES,
         colour="#8f4636", photo="mustard.webp", tub="mustard-5l.webp",
         blurb="Sharp and pungent, the way good mustard oil should be. Winter's oil for pickles and fish.",
         uses=["Pickles", "Fish curry", "North Indian dishes", "Winter massage (traditional)"],
         note="Heat it until it just smokes, then cool slightly before tempering."),
    dict(slug="safflower-oil", key="safflower", name="Safflower Oil", te="కుసుమ నూనె", roman="Kusuma nune",
         method="Cold pressed", use="cooking", per_litre=420, sizes=ALL_SIZES,
         colour="#d2702f", photo="safflower.webp", tub="safflower-5l.webp",
         blurb="Light in colour and taste. A mild oil for daily cooking that lets the spices lead.",
         uses=["Daily curries", "Stir fries", "Rotis and parathas", "Baking"],
         note="Mild flavour, good for people moving away from refined oil."),
    dict(slug="sesame-oil", key="sesame", name="Sesame Oil", te="నువ్వుల నూనె", roman="Nuvvula nune",
         method="Cold pressed", use="cooking", per_litre=520, sizes=ALL_SIZES,
         colour="#b07a3c", photo="sesame.webp", tub="sesame-5l.webp",
         blurb="Deep aroma for pickles, podis and festival cooking. The oil families light the Karthika deepam with.",
         uses=["Avakaya and other pickles", "Podis and chutneys", "Pulihora", "Deepam lamps"],
         note="Its strong aroma means a little goes a long way."),
    dict(slug="castor-oil", key="castor", name="Castor Oil", te="ఆముదం", roman="Amudam",
         method="Cold pressed", use="care", per_litre=400, sizes=ALL_SIZES,
         colour="#5e544b", photo="castor.webp", tub=None,
         blurb="Thick, slow-pouring castor oil for traditional hair and external use.",
         uses=["Hair oiling", "Eyebrows and lashes (traditional)", "Wooden furniture care"],
         note="For external use only, as printed on the label."),
    dict(slug="niger-oil", key="niger", name="Niger Seed Oil", te="వెర్రి నువ్వుల నూనె", roman="Verri nuvvula nune",
         method="Cold pressed", use="cooking", per_litre=480, sizes=ALL_SIZES,
         colour="#7d6a38", photo=None, tub=None,
         blurb="A traditional Deccan oil, pressed in small batches from niger seed. Mild and nutty.",
         uses=["Curries", "Chutneys", "Village-style cooking", "Rotating with groundnut oil"],
         note="One of the oils Satish recommends rotating through the month."),
    dict(slug="flaxseed-oil", key="flaxseed", name="Flaxseed Oil", te="అవిసె నూనె", roman="Avise nune",
         method="Cold pressed", use="specialty", per_litre=1400, sizes=ALL_SIZES,
         colour="#9a6c3f", photo=None, tub=None,
         blurb="A delicate oil for cold use. Drizzle it, don't fry with it.",
         uses=["Drizzle on salads", "Mix into curd rice", "Add to chutneys after cooking"],
         note="Not for high heat. Store away from light and use within a few weeks of opening."),
    dict(slug="kalonji-oil", key="kalonji", name="Kalonji Oil", te="కలోంజి నూనె", roman="Black seed oil",
         method="Cold pressed", use="specialty", per_litre=3000, sizes=ALL_SIZES,
         colour="#3f4436", photo=None, tub=None,
         blurb="Black seed (nigella) oil, pressed in small batches. Strong, peppery and used by the spoonful.",
         uses=["Traditional use by the spoon", "Hair oiling blends", "Pickle tempering"],
         note="Very strong flavour. Start with a few drops."),
    dict(slug="badam-oil", key="badam", name="Badam Oil", te="బాదం నూనె", roman="Almond oil",
         method="Cold pressed", use="care", per_litre=4000, sizes=ALL_SIZES,
         colour="#a07b55", photo=None, tub=None,
         blurb="Pressed from badam kernels for the traditional baby massage and winter hair care.",
         uses=["Baby massage (traditional)", "Hair care", "Dry skin in winter"],
         note="Patch test on skin first."),
]

USE_LABEL = {"cooking": "Cooking", "both": "Cooking & care", "specialty": "Specialty", "care": "Personal care"}

for o in OILS:
    o["mrp"] = {sz: m for sz, m in MRP.get(o["slug"], {}).items() if sz in o["sizes"]}
    o["prices"] = {sz: offer(m, o["slug"], sz) for sz, m in o["mrp"].items()}
    o["sizes"] = [sz for sz in o["sizes"] if sz in o["mrp"]]  # unpriced packs stay off the site

# pin, area, ring, delivery charge (₹), days  -- CONFIRM all with the delivery team
AREAS = [
    ("500074", "L.B. Nagar", 1, 0, "Daily"),
    ("500079", "Bairamalguda · Karmanghat · Champapet", 1, 0, "Daily"),
    ("500035", "Saroornagar · Kothapet", 1, 0, "Daily"),
    ("500060", "Dilsukhnagar · Chaitanyapuri", 1, 0, "Daily"),
    ("500070", "Vanasthalipuram · Hastinapuram", 1, 0, "Daily"),
    ("500068", "Nagole · Mansoorabad", 1, 0, "Daily"),
    ("501505", "Hayathnagar · Pedda Amberpet", 2, 40, "Mon, Wed, Fri"),
    ("500097", "Meerpet · Jillelaguda", 2, 40, "Mon, Wed, Fri"),
    ("500058", "Badangpet · Almasguda", 2, 40, "Mon, Wed, Fri"),
    ("500059", "Saidabad · Santoshnagar", 2, 40, "Tue, Thu, Sat"),
    ("500036", "Malakpet · Moosarambagh", 2, 40, "Tue, Thu, Sat"),
    ("500039", "Uppal", 2, 40, "Tue, Thu, Sat"),
    ("500092", "Boduppal · Peerzadiguda", 2, 60, "Tue, Thu, Sat"),
    ("500013", "Ramanthapur", 2, 60, "Tue, Thu, Sat"),
    # Ring 3: the rest of Hyderabad, next day. Free on 5 L or more like everywhere else -- Kalyan, 4 Dec 2026
    ("500001", "Abids · Nampally", 3, 60, "Next day"),
    ("500002", "Charminar", 3, 60, "Next day"),
    ("500003", "Secunderabad", 3, 60, "Next day"),
    ("500004", "Khairatabad · Lakdikapul", 3, 60, "Next day"),
    ("500005", "Chandrayangutta", 3, 60, "Next day"),
    ("500007", "Tarnaka · Habsiguda", 3, 60, "Next day"),
    ("500008", "Tolichowki · Golconda", 3, 60, "Next day"),
    ("500010", "Alwal", 3, 60, "Next day"),
    ("500011", "Bowenpally", 3, 60, "Next day"),
    ("500012", "Begum Bazar", 3, 60, "Next day"),
    ("500014", "Kompally", 3, 60, "Next day"),
    ("500015", "Trimulgherry", 3, 60, "Next day"),
    ("500016", "Begumpet · Ameerpet", 3, 60, "Next day"),
    ("500017", "Lalaguda · Mettuguda", 3, 60, "Next day"),
    ("500018", "Sanathnagar · Erragadda", 3, 60, "Next day"),
    ("500019", "Lingampally", 3, 60, "Next day"),
    ("500020", "Musheerabad", 3, 60, "Next day"),
    ("500026", "Marredpally", 3, 60, "Next day"),
    ("500027", "Kachiguda · Barkatpura", 3, 60, "Next day"),
    ("500028", "Mehdipatnam", 3, 60, "Next day"),
    ("500029", "Himayatnagar · Narayanguda", 3, 60, "Next day"),
    ("500030", "Rajendranagar", 3, 60, "Next day"),
    ("500032", "Gachibowli", 3, 60, "Next day"),
    ("500033", "Jubilee Hills", 3, 60, "Next day"),
    ("500034", "Banjara Hills", 3, 60, "Next day"),
    ("500037", "Balanagar", 3, 60, "Next day"),
    ("500038", "S.R. Nagar", 3, 60, "Next day"),
    ("500040", "Moula Ali", 3, 60, "Next day"),
    ("500044", "Amberpet · Vidyanagar", 3, 60, "Next day"),
    ("500047", "Malkajgiri", 3, 60, "Next day"),
    ("500048", "Attapur", 3, 60, "Next day"),
    ("500049", "Miyapur", 3, 60, "Next day"),
    ("500050", "Chanda Nagar", 3, 60, "Next day"),
    ("500053", "Falaknuma", 3, 60, "Next day"),
    ("500055", "Jeedimetla", 3, 60, "Next day"),
    ("500056", "Neredmet", 3, 60, "Next day"),
    ("500062", "ECIL · A.S. Rao Nagar", 3, 60, "Next day"),
    ("500064", "Bahadurpura", 3, 60, "Next day"),
    ("500072", "Kukatpally", 3, 60, "Next day"),
    ("500076", "Nacharam", 3, 60, "Next day"),
    ("500077", "Katedan", 3, 60, "Next day"),
    ("500081", "Madhapur · HITEC City", 3, 60, "Next day"),
    ("500082", "Panjagutta", 3, 60, "Next day"),
    ("500084", "Kondapur", 3, 60, "Next day"),
    ("500085", "KPHB Colony", 3, 60, "Next day"),
    ("500088", "Ghatkesar", 3, 60, "Next day"),
    ("500089", "Manikonda", 3, 60, "Next day"),
    ("500090", "Nizampet · Bachupally", 3, 60, "Next day"),
    ("500094", "Sainikpuri", 3, 60, "Next day"),
    ("500095", "Koti", 3, 60, "Next day"),
    ("500098", "Medipally", 3, 60, "Next day"),
    ("501218", "Shamshabad", 3, 60, "Next day"),
    ("501401", "Medchal", 3, 60, "Next day"),
]
# Free delivery anywhere in Hyderabad on 5 L or more (FREE_DELIVERY_ML). 0 turns the order-value rule off.
FREE_DELIVERY_OVER = 0
FREE_DELIVERY_ML = 5000
COD_LIMIT = 5000

COUPONS = {  # code: (type, value, min order, description) -- Kalyan, 4 Dec 2026
    "INDYUG5": ("pct", 5, 0, "5% off any oil, any pack"),
}

AREA_PAGES = [
    dict(slug="cold-pressed-oil-lb-nagar", area="L.B. Nagar", pins="500074 · 500079", km="0–2 km",
         intro="Our ganuga runs in Bairamalguda, a few minutes from the L.B. Nagar ring road. If you live in L.B. Nagar you can collect a bottle on the way home, or we bring it to your door the same day.",
         note="You are welcome to visit the unit and see the oil being pressed. Call ahead so someone is free to show you around.",
         hub=True),
    dict(slug="cold-pressed-oil-dilsukhnagar", area="Dilsukhnagar", pins="500060", km="about 3 km",
         intro="Dilsukhnagar is one of our busiest delivery routes. Families here order the 1 L bottles, and sweet shops and tiffin centres take the 15 L groundnut tins.",
         note="Orders placed before 1 pm usually reach Dilsukhnagar and Chaitanyapuri the same evening."),
    dict(slug="cold-pressed-oil-vanasthalipuram", area="Vanasthalipuram", pins="500070", km="about 4 km",
         intro="Vanasthalipuram and Hastinapuram sit right on our daily route out of Bairamalguda.",
         note="Apartment associations in Vanasthalipuram can book a sampling stall: we bring the oils and you taste before you buy."),
    dict(slug="cold-pressed-oil-nagole", area="Nagole", pins="500068", km="about 4 km",
         intro="We deliver to Nagole and Mansoorabad every day, from the metro station side up to the Bandlaguda road.",
         note="Gated communities in Nagole can place one combined order and get free delivery to the gate."),
    dict(slug="cold-pressed-oil-hayathnagar", area="Hayathnagar", pins="501505", km="about 8 km",
         intro="Hayathnagar and Pedda Amberpet are on our Monday, Wednesday and Friday route.",
         note="Order by the evening before a delivery day and we bring it on the next run."),
    dict(slug="cold-pressed-oil-uppal", area="Uppal and Boduppal", pins="500039 · 500092", km="about 9 km",
         intro="Uppal and Boduppal get deliveries on Tuesdays, Thursdays and Saturdays.",
         note="5 L tins are the most popular order here; one tin lasts a family of four about a month."),
]

FAQS = [
    ("What is the difference between wood pressed and cold pressed?",
     "Both press the seed without added heat or chemicals. Wood pressed oil comes from a traditional wooden press, the ganuga or ghani. Cold pressed is the wider term: any slow mechanical press that keeps the seed below about 50 °C, so wood pressed is one kind of cold pressing. INDYUG oils are slow cold pressed: pressed slowly from a single seed, with no solvent, no bleaching and no deodorising, then settled and filtered."),
    ("Why does cold pressed oil cost more than refined oil?",
     "A slow press gets less oil from each kilo of seed, it runs slowly, and nothing is added to stretch the oil. You also tend to use less, because the flavour is stronger."),
    ("How long does the oil keep?",
     "Use it within 6 to 9 months of the pressing date on the label. Keep it closed, away from sunlight and away from the stove."),
    ("Which areas do you deliver to?",
     "Our own team delivers across all of Hyderabad: the same day around L.B. Nagar (Dilsukhnagar, Kothapet, Saroornagar, Vanasthalipuram, Nagole and nearby), and the next day everywhere else, from Kukatpally and Gachibowli to Medchal and Shamshabad. Delivery is free anywhere in Hyderabad when your order has 5 L of oil or more. Enter your pincode at checkout to see your delivery day."),
    ("How do I pay?",
     "Cash on delivery, or UPI. If you choose UPI we show a QR code for the exact amount; once we see the payment we confirm the order on WhatsApp."),
    ("Can I order 15 litre tins for my restaurant or sweet shop?",
     "Yes. Groundnut, sesame, safflower and mustard come in 15 L tins. For regular bulk supply or white-label packing, use the bulk enquiry form."),
    ("Is INDYUG certified by ICAR-IIOR?",
     "INDYUG was incubated, guided and supported by the Agri-Business Incubation unit of ICAR-Indian Institute of Oilseeds Research, Hyderabad. It is an incubation, not a product certification."),
]

# Pressing log -- SAMPLE until the unit keeps a real batch book (admin writes overrides to localStorage "indyug_batches")
BATCHES = [
    {"code": "GN-2610-A", "slug": "groundnut-oil", "pressed_on": "2026-10-26", "litres": 120},
    {"code": "SE-2510-A", "slug": "sesame-oil", "pressed_on": "2026-10-25", "litres": 80},
    {"code": "SF-2410-A", "slug": "safflower-oil", "pressed_on": "2026-10-24", "litres": 60},
    {"code": "MU-2310-A", "slug": "mustard-oil", "pressed_on": "2026-10-23", "litres": 50},
    {"code": "CO-2210-A", "slug": "coconut-oil", "pressed_on": "2026-10-22", "litres": 40},
    {"code": "NI-2010-A", "slug": "niger-oil", "pressed_on": "2026-10-20", "litres": 20},
    {"code": "FL-1910-A", "slug": "flaxseed-oil", "pressed_on": "2026-10-19", "litres": 8},
    {"code": "KA-1810-A", "slug": "kalonji-oil", "pressed_on": "2026-10-18", "litres": 5},
    {"code": "BA-1810-A", "slug": "badam-oil", "pressed_on": "2026-10-18", "litres": 5},
    {"code": "CA-1710-A", "slug": "castor-oil", "pressed_on": "2026-10-17", "litres": 15},
]
GOOGLE = {"rating": 4.6, "count": 7, "url": "https://www.google.com/maps/search/?api=1&query=Indyug+Cold+Pressed+Oils"}  # from public listing 28 Oct 2026
BUNDLES = [(3, 10), (2, 5)]  # same item: qty >= n -> pct off that line (SAMPLE)
