// Benefits of each oil, shown on its product page (ProductBenefits.tsx).
// Kept to what is well established: what the oil is made of (typical values for that oil, not a lab test of a
// batch), how it behaves in the kitchen, and how it is traditionally used. No cure or disease claims: food
// claims in India fall under FSSAI's advertising and claims rules. CONFIRM: client to approve before launch.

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
      { title: "The kick is natural", text: "Its sharpness comes from compounds released when the seed is crushed cold. Kachi ghani pressing keeps them." },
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
