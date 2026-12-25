// Benefits of each oil, shown on its product page (ProductBenefits.tsx).
// Kept to what is well established: what the oil is made of (typical values for that oil, not a lab test of a
// batch), how it behaves in the kitchen, and how it is traditionally used. No cure or disease claims: food
// claims in India fall under FSSAI's advertising and claims rules. CONFIRM: client to approve before launch.

import type { Locale } from "./i18n";

export type Benefit = { title: string; text: string };
export type OilBenefits = { inside: string[]; points: Benefit[] };

export const BENEFITS: Record<string, OilBenefits> = {
  "groundnut-oil": {
    inside: ["About 80% unsaturated fat", "Oleic acid (monounsaturated)", "Natural vitamin E"],
    points: [
      { title: "Made for everyday heat", text: "It holds up well to tadka, curries and frying, which is why it has been the daily oil of Telugu kitchens for generations." },
      { title: "Mostly unsaturated fat", text: "About four-fifths of groundnut oil is unsaturated fat, much of it oleic acid, the same fat olive oil is known for." },
      { title: "Vitamin E from the seed", text: "Because it is never refined, the oil keeps the vitamin E that occurs naturally in groundnuts." },
      { title: "Real groundnut taste", text: "Nutty and golden. You can taste it in dosa, pesarattu and fried snacks, where refined oil tastes of nothing." },
    ],
  },
  "sesame-oil": {
    inside: ["Sesamin and sesamol", "Natural vitamin E", "Balanced mono- and polyunsaturated fat"],
    points: [
      { title: "Keeps well on its own", text: "Sesame oil carries its own antioxidants, sesamin and sesamol, which help it stay fresh. It is one reason it is the traditional oil for pickles." },
      { title: "Balanced fats", text: "Roughly equal parts monounsaturated and polyunsaturated fat, with natural vitamin E from the seed." },
      { title: "A little goes a long way", text: "Its deep aroma means one spoon flavours a whole pot of pulihora or a jar of podi." },
      { title: "Oil baths and deepam (traditional)", text: "Used for the weekly oil bath, for oil pulling, and to light the Karthika deepam." },
    ],
  },
  "safflower-oil": {
    inside: ["Mostly unsaturated fat", "Low in saturated fat", "Natural vitamin E"],
    points: [
      { title: "Light on taste", text: "Pale and mild, so the spices lead. Good when you want the dish to taste of the masala, not the oil." },
      { title: "Low in saturated fat", text: "Safflower oil is among the lowest in saturated fat of the common cooking oils." },
      { title: "An easy switch from refined oil", text: "Its neutral taste makes it the gentlest move for families used to refined sunflower oil." },
      { title: "Rotis, baking, stir fries", text: "It doesn't overpower doughs or baked things, and works for quick, high-flame cooking." },
    ],
  },
  "mustard-oil": {
    inside: ["Omega-3 (ALA)", "Monounsaturated fat", "Natural pungency"],
    points: [
      { title: "Plant omega-3", text: "Mustard oil contains alpha-linolenic acid (ALA), a plant omega-3 that most cooking oils have very little of." },
      { title: "The kick is natural", text: "Its sharpness comes from compounds released when the seed is crushed. Slow pressing, with no added heat, keeps them." },
      { title: "Made for pickles and fish", text: "Its pungency suits mango and lime pickles and fish curry, the way it is used across north and east India." },
      { title: "Winter massage (traditional)", text: "Warmed and rubbed in during winter, a long-standing practice in many Indian homes." },
    ],
  },
  "coconut-oil": {
    inside: ["Lauric acid (about half)", "Medium-chain fats", "Stable saturated fat"],
    points: [
      { title: "Steady under heat", text: "Mostly saturated fat, so it resists breaking down when you sauté coastal curries or fry sweets." },
      { title: "Rich in lauric acid", text: "About half of coconut oil is lauric acid, a medium-chain fat found in few other foods." },
      { title: "Hair oiling (traditional)", text: "Massaged into the hair and scalp before a head bath, the ritual every grandmother swears by." },
      { title: "For dry skin", text: "A plain, pure moisturiser for dry hands, feet and heels." },
    ],
  },
  "niger-oil": {
    inside: ["Linoleic acid (omega-6)", "Mostly unsaturated fat", "Mild and nutty"],
    points: [
      { title: "A Deccan tradition", text: "Niger seed has been grown and pressed in this region for generations, long before refined oils arrived." },
      { title: "Mostly unsaturated fat", text: "Most of the oil is unsaturated, with plenty of linoleic acid, an essential fat the body can't make." },
      { title: "Built for rotation", text: "Its fats differ from groundnut's, so taking turns between the two gives your kitchen variety through the month." },
      { title: "Mild, nutty taste", text: "Gentle enough for daily curries and chutneys, with a village-style flavour." },
    ],
  },
  "flaxseed-oil": {
    inside: ["Omega-3 (ALA), about half the oil", "Polyunsaturated fat"],
    points: [
      { title: "Richest plant omega-3", text: "About half of flaxseed oil is alpha-linolenic acid (ALA), making it one of the richest plant sources of omega-3." },
      { title: "Best used raw", text: "Its delicate fats break down with heat, so drizzle it over food after cooking instead of frying with it." },
      { title: "Easy to add", text: "A spoon stirred into curd rice, chutney or salad. No change to how you cook." },
      { title: "Fresh is everything", text: "Cold pressed in small batches. Keep it away from light and finish it within a few weeks of opening." },
    ],
  },
  "kalonji-oil": {
    inside: ["Thymoquinone", "Unsaturated fats", "Strong and peppery"],
    points: [
      { title: "An old tradition", text: "Black seed oil has been taken by the spoon across South Asia and the Middle East for centuries." },
      { title: "Contains thymoquinone", text: "The compound black seed is best known for, kept intact because the seed is pressed cold." },
      { title: "Hair oiling blends (traditional)", text: "Mixed into coconut or sesame oil for scalp massage." },
      { title: "A few drops is enough", text: "Very strong and peppery. Start with a few drops, in food or in a hair blend." },
    ],
  },
  "badam-oil": {
    inside: ["Oleic acid", "Natural vitamin E", "Light texture"],
    points: [
      { title: "Gentle for baby massage (traditional)", text: "Light and slow to go sticky, the oil used for the traditional baby massage." },
      { title: "Vitamin E from the kernel", text: "Almonds are naturally rich in vitamin E, and cold pressing keeps it in the oil." },
      { title: "For winter-dry skin", text: "A light layer after a bath for dry, flaky skin in the cold months." },
      { title: "Soft, manageable hair", text: "A few drops through the ends, or a warm oil massage before a head bath." },
    ],
  },
  "castor-oil": {
    inside: ["Ricinoleic acid (about 90%)", "Thick and slow-pouring"],
    points: [
      { title: "Unlike any other oil", text: "About 90% of castor oil is ricinoleic acid, a fat almost no other oil has. It is what makes it so thick." },
      { title: "Hair oiling (traditional)", text: "Massaged into the scalp, often mixed with coconut oil to make it easier to spread." },
      { title: "Brows and lashes (traditional)", text: "A tiny amount brushed on at night, a common home practice." },
      { title: "Around the house", text: "Rubbed into wooden furniture and leather to bring back the shine. For external use only." },
    ],
  },
};

// Telugu: same points, same meaning. Telugu is a draft awaiting native review.
export const BENEFITS_TE: Record<string, OilBenefits> = {
  "groundnut-oil": {
    inside: ["సుమారు 80% అసంతృప్త కొవ్వు", "ఒలియిక్ యాసిడ్ (మోనో అసంతృప్త)", "సహజ విటమిన్ E"],
    points: [
      { title: "రోజువారీ వేడికి తగినది", text: "తాలింపు, కూరలు, వేపుళ్లకు బాగా నిలుస్తుంది. అందుకే తరతరాలుగా తెలుగు వంటింట్లో రోజూ వాడే నూనె ఇదే." },
      { title: "ఎక్కువగా అసంతృప్త కొవ్వు", text: "వేరుశెనగ నూనెలో దాదాపు ఐదింట నాలుగు వంతులు అసంతృప్త కొవ్వు. అందులో చాలా వరకు ఒలియిక్ యాసిడ్, ఆలివ్ నూనెకు పేరు తెచ్చిన కొవ్వే." },
      { title: "గింజలోని విటమిన్ E", text: "రిఫైన్ చేయకపోవడం వల్ల వేరుశెనగలో సహజంగా ఉండే విటమిన్ E నూనెలోనే ఉంటుంది." },
      { title: "అసలైన వేరుశెనగ రుచి", text: "కమ్మగా, బంగారు రంగులో. రిఫైన్డ్ నూనెకు రుచే ఉండని దోశ, పెసరట్టు, చిరుతిళ్లలో దీని రుచి తెలుస్తుంది." },
    ],
  },
  "sesame-oil": {
    inside: ["సెసమిన్, సెసమాల్", "సహజ విటమిన్ E", "సమతుల్యమైన మోనో, పాలీ అసంతృప్త కొవ్వు"],
    points: [
      { title: "తనంతట తానే నిల్వ ఉంటుంది", text: "నువ్వుల నూనెలో సెసమిన్, సెసమాల్ అనే సొంత యాంటీఆక్సిడెంట్లు ఉంటాయి; అవి నూనె తాజాగా ఉండేందుకు సహాయపడతాయి. ఊరగాయలకు ఇది సంప్రదాయ నూనె కావడానికి అదొక కారణం." },
      { title: "సమతుల్యమైన కొవ్వులు", text: "మోనో అసంతృప్త, పాలీ అసంతృప్త కొవ్వు దాదాపు సమానంగా ఉంటాయి; గింజ నుంచి వచ్చే సహజ విటమిన్ E కూడా ఉంటుంది." },
      { title: "కొంచెం చాలు", text: "ఘాటైన సువాసన వల్ల ఒక్క చెంచా వేస్తే గిన్నెడు పులిహోరకో, సీసాడు పొడికో రుచి వస్తుంది." },
      { title: "తలంటు, దీపం (సంప్రదాయం)", text: "వారానికోసారి తలంటు స్నానానికి, ఆయిల్ పుల్లింగ్‌కి, కార్తీక దీపం వెలిగించడానికి వాడతారు." },
    ],
  },
  "safflower-oil": {
    inside: ["ఎక్కువగా అసంతృప్త కొవ్వు", "సంతృప్త కొవ్వు తక్కువ", "సహజ విటమిన్ E"],
    points: [
      { title: "రుచిలో తేలిక", text: "లేత రంగు, తేలికపాటి రుచి, కాబట్టి మసాలా రుచే ముందుంటుంది. వంటకానికి నూనె రుచి కాకుండా మసాలా రుచి కావాలనుకున్నప్పుడు బాగుంటుంది." },
      { title: "సంతృప్త కొవ్వు తక్కువ", text: "సాధారణ వంట నూనెల్లో అతి తక్కువ సంతృప్త కొవ్వు ఉన్నవాటిలో కుసుమ నూనె ఒకటి." },
      { title: "రిఫైన్డ్ నూనె నుంచి సులభంగా మారవచ్చు", text: "రుచి తటస్థంగా ఉండటం వల్ల రిఫైన్డ్ సన్‌ఫ్లవర్ నూనె అలవాటున్న కుటుంబాలకు ఇది తేలికైన మార్పు." },
      { title: "రొట్టెలు, బేకింగ్, స్టర్ ఫ్రై", text: "పిండి వంటలు, బేక్ చేసినవాటి రుచిని కప్పేయదు; పెద్ద మంట మీద త్వరగా చేసే వంటకూ సరిపోతుంది." },
    ],
  },
  "mustard-oil": {
    inside: ["ఒమేగా-3 (ALA)", "మోనో అసంతృప్త కొవ్వు", "సహజ ఘాటు"],
    points: [
      { title: "మొక్కల నుంచి ఒమేగా-3", text: "ఆవ నూనెలో ఆల్ఫా-లినోలెనిక్ యాసిడ్ (ALA) ఉంటుంది; చాలా వంట నూనెల్లో ఈ మొక్కల ఒమేగా-3 చాలా తక్కువ." },
      { title: "ఘాటు సహజమైనది", text: "గింజను నలిపినప్పుడు విడుదలయ్యే పదార్థాల వల్లే ఆ ఘాటు వస్తుంది. వేడి లేకుండా నెమ్మదిగా ఆడించడం వాటిని అలాగే ఉంచుతుంది." },
      { title: "ఊరగాయలకు, చేపలకు", text: "మామిడి, నిమ్మ ఊరగాయలకు, చేపల కూరకు దీని ఘాటు బాగా నప్పుతుంది; ఉత్తర, తూర్పు భారతదేశంలో ఇలాగే వాడతారు." },
      { title: "చలికాలం మసాజ్ (సంప్రదాయం)", text: "చలికాలంలో గోరువెచ్చగా చేసి ఒంటికి రాయడం చాలా ఇళ్లలో ఎప్పటినుంచో ఉన్న అలవాటు." },
    ],
  },
  "coconut-oil": {
    inside: ["లారిక్ యాసిడ్ (సుమారు సగం)", "మీడియం-చెయిన్ కొవ్వులు", "నిలకడైన సంతృప్త కొవ్వు"],
    points: [
      { title: "వేడికి నిలకడగా ఉంటుంది", text: "ఎక్కువగా సంతృప్త కొవ్వు కాబట్టి తీర ప్రాంత కూరలు వేయించేటప్పుడు, స్వీట్లు చేసేటప్పుడు త్వరగా పాడవదు." },
      { title: "లారిక్ యాసిడ్ ఎక్కువ", text: "కొబ్బరి నూనెలో దాదాపు సగం లారిక్ యాసిడ్; ఈ మీడియం-చెయిన్ కొవ్వు చాలా తక్కువ ఆహారాల్లో ఉంటుంది." },
      { title: "తలకు నూనె (సంప్రదాయం)", text: "తలస్నానానికి ముందు జుట్టుకు, తలకు మర్దన చేయడం; ప్రతి అమ్మమ్మ నమ్మే అలవాటు." },
      { title: "పొడి చర్మానికి", text: "పొడిబారిన చేతులు, పాదాలు, మడమలకు స్వచ్ఛమైన, సాదా మాయిశ్చరైజర్." },
    ],
  },
  "niger-oil": {
    inside: ["లినోలెయిక్ యాసిడ్ (ఒమేగా-6)", "ఎక్కువగా అసంతృప్త కొవ్వు", "తేలికగా, కమ్మగా"],
    points: [
      { title: "దక్కన్ సంప్రదాయం", text: "రిఫైన్డ్ నూనెలు రాకముందు నుంచే ఈ ప్రాంతంలో వెర్రి నువ్వులు పండించి, ఆడిస్తున్నారు." },
      { title: "ఎక్కువగా అసంతృప్త కొవ్వు", text: "నూనెలో ఎక్కువ భాగం అసంతృప్త కొవ్వు; శరీరం తనంతట తాను తయారు చేసుకోలేని లినోలెయిక్ యాసిడ్ పుష్కలంగా ఉంటుంది." },
      { title: "మార్చి మార్చి వాడటానికి", text: "దీని కొవ్వులు వేరుశెనగ నూనెవాటికి భిన్నం, కాబట్టి నెలంతా రెండింటినీ మార్చి మార్చి వాడితే వంటింట్లో వైవిధ్యం వస్తుంది." },
      { title: "తేలికైన, కమ్మని రుచి", text: "రోజువారీ కూరలకు, పచ్చళ్లకు సరిపోయేంత తేలికగా, పల్లెటూరి రుచితో ఉంటుంది." },
    ],
  },
  "flaxseed-oil": {
    inside: ["ఒమేగా-3 (ALA), నూనెలో దాదాపు సగం", "పాలీ అసంతృప్త కొవ్వు"],
    points: [
      { title: "మొక్కల్లో అత్యధిక ఒమేగా-3", text: "అవిసె నూనెలో దాదాపు సగం ఆల్ఫా-లినోలెనిక్ యాసిడ్ (ALA); అందుకే ఒమేగా-3 ఎక్కువగా ఉండే మొక్కల ఆధారాల్లో ఇది ఒకటి." },
      { title: "వేడి చేయకుండా వాడండి", text: "దీని సున్నితమైన కొవ్వులు వేడికి పాడవుతాయి, కాబట్టి వేయించకుండా వండిన తర్వాత పైన చల్లుకోండి." },
      { title: "కలుపుకోవడం సులభం", text: "పెరుగన్నంలో, పచ్చడిలో, సలాడ్‌లో ఒక చెంచా కలిపితే చాలు. వంట పద్ధతి మార్చక్కర్లేదు." },
      { title: "తాజాదనమే ముఖ్యం", text: "చిన్న బ్యాచుల్లో చల్లగా ఆడించినది. వెలుతురు తగలని చోట పెట్టి, మూత తీసిన కొన్ని వారాల్లో వాడేయండి." },
    ],
  },
  "kalonji-oil": {
    inside: ["థైమోక్వినోన్", "అసంతృప్త కొవ్వులు", "ఘాటుగా, మిరియాల రుచి"],
    points: [
      { title: "పాత సంప్రదాయం", text: "దక్షిణ ఆసియా, మధ్యప్రాచ్య దేశాల్లో శతాబ్దాలుగా కలోంజీ నూనెను చెంచాతో తీసుకుంటున్నారు." },
      { title: "థైమోక్వినోన్ ఉంటుంది", text: "కలోంజీకి బాగా పేరు తెచ్చిన పదార్థం ఇదే; గింజను చల్లగా ఆడించడం వల్ల అది అలాగే ఉంటుంది." },
      { title: "తలకు నూనె మిశ్రమాలు (సంప్రదాయం)", text: "కొబ్బరి లేదా నువ్వుల నూనెలో కలిపి తలకు మర్దన చేస్తారు." },
      { title: "కొన్ని చుక్కలు చాలు", text: "చాలా ఘాటుగా, మిరియాల రుచితో ఉంటుంది. ఆహారంలో అయినా, జుట్టు మిశ్రమంలో అయినా కొన్ని చుక్కలతో మొదలుపెట్టండి." },
    ],
  },
  "badam-oil": {
    inside: ["ఒలియిక్ యాసిడ్", "సహజ విటమిన్ E", "తేలికైన నూనె"],
    points: [
      { title: "పసిపిల్లల మసాజ్‌కి మృదువు (సంప్రదాయం)", text: "తేలికగా ఉండి త్వరగా జిగటగా మారదు; సంప్రదాయ పసిపిల్లల మసాజ్‌కి వాడే నూనె." },
      { title: "పప్పులోని విటమిన్ E", text: "బాదంలో సహజంగానే విటమిన్ E ఎక్కువ; చల్లగా ఆడించడం వల్ల అది నూనెలోనే ఉంటుంది." },
      { title: "చలికాలపు పొడి చర్మానికి", text: "చలికాలంలో పొడిబారి పొలుసులు రాలే చర్మానికి స్నానం తర్వాత పలుచగా రాయండి." },
      { title: "మృదువైన జుట్టు", text: "జుట్టు చివర్లకు కొన్ని చుక్కలు, లేదా తలస్నానానికి ముందు గోరువెచ్చని నూనెతో మర్దన." },
    ],
  },
  "castor-oil": {
    inside: ["రిసినోలెయిక్ యాసిడ్ (సుమారు 90%)", "చిక్కగా, నెమ్మదిగా జారుతుంది"],
    points: [
      { title: "మరే నూనెలా ఉండదు", text: "ఆముదంలో దాదాపు 90% రిసినోలెయిక్ యాసిడ్; ఈ కొవ్వు మరే నూనెలోనూ దాదాపు ఉండదు. అందుకే ఇంత చిక్కగా ఉంటుంది." },
      { title: "తలకు నూనె (సంప్రదాయం)", text: "తలకు మర్దన చేస్తారు; సులభంగా పరుచుకోవడానికి తరచూ కొబ్బరి నూనెతో కలుపుతారు." },
      { title: "కనుబొమ్మలు, రెప్పలు (సంప్రదాయం)", text: "రాత్రి కొంచెం రాయడం చాలా ఇళ్లలో ఉన్న అలవాటు." },
      { title: "ఇంట్లో వాడకం", text: "చెక్క ఫర్నిచర్, తోలు వస్తువులకు రాస్తే మెరుపు తిరిగి వస్తుంది. బయటి వాడకానికి మాత్రమే." },
    ],
  },
};

/** The benefits of an oil in the page's language. */
export function benefitsFor(slug: string, lang: Locale): OilBenefits | undefined {
  return (lang === "te" ? BENEFITS_TE : BENEFITS)[slug];
}
