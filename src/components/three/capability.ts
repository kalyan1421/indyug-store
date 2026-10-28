/** Decide whether this device should get 3D at all. Kept apart from bottle3d so three.js isn't loaded to ask. */
export function canRun3D(): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };
  const c = nav.connection;
  if (c && (c.saveData || /2g|3g/.test(c.effectiveType || ""))) return false;
  if (nav.deviceMemory && nav.deviceMemory < 3) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}
