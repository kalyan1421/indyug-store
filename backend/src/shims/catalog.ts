// Stub for src/lib/catalog.ts inside the API bundle. The catalogue is served by the storefront; the API only
// needs the tag name, and never loads the catalogue or coupons.
export const CATALOG_TAG = "catalog";

export async function getLiveCatalog(): Promise<never> {
  throw new Error("the catalogue is served by the storefront, not the API");
}

export async function getCoupon(): Promise<never> {
  throw new Error("coupons are checked by the storefront, not the API");
}
