// Shared catalog and pricing types. All money is integer paise.

// Oils come in ml/L; other products (Admin → Products, "Other product") in g/kg or pieces.
// "200ml" stays only so old order rows still read; nothing new is made in it.
export type PackSize =
  | "50ml" | "200ml" | "500ml" | "1l" | "5l" | "15l"
  | "100g" | "250g" | "500g" | "1kg" | "2kg" | "5kg"
  | "1pc" | "3pc" | "6pc";
export type OilUse = "cooking" | "both" | "specialty" | "care" | "other"; // "other" = not an oil

export type Variant = {
  size: PackSize;
  pricePaise: number;
  mrpPaise: number;
  image: string | null;
  imageIsConcept: boolean;
  stock: number | null; // null = not tracked
};

export type Product = {
  slug: string;
  name: string;
  nameTe: string;
  nameRoman: string;
  method: string;
  use: OilUse;
  blurb: string;
  uses: string[];
  note: string | null;
  tint: string;
  categories: string[]; // category slugs, in the admin's order
  variants: Variant[];
};

/** A shop category (Admin → Categories). Telugu name falls back to English. */
export type Category = { slug: string; name: string; nameTe: string };

export type Zone = {
  pincode: string;
  area: string;
  ring: number;
  feePaise: number;
  days: string;
  codOk: boolean;
};

export type Bundle = { minQty: number; pct: number };

export type Batch = { code: string; slug: string; pressedOn: string; litres: number | null };

export type StoreSettings = {
  freeDeliveryOverPaise: number;
  freeDeliveryMinMl: number;
  codLimitPaise: number;
  /** Orders without an account (Admin → Team & settings). Missing = allowed. */
  guestCheckout?: boolean;
};

export type Banner = { message: string; link: string | null };

export type Catalog = {
  banners?: Banner[];
  categories: Category[];
  products: Product[];
  zones: Zone[];
  bundles: Bundle[];
  batches: Batch[];
  settings: StoreSettings;
};

export type Coupon = {
  code: string;
  kind: "pct" | "flat";
  value: number; // pct: whole percent; flat: paise
  minOrderPaise: number;
  maxDiscountPaise: number | null;
  sizes: PackSize[] | null;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
  maxUses: number | null;
  used: number;
  active: boolean;
};
