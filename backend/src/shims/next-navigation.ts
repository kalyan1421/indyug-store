/** Stand-in for next/navigation (only pulled in by the locale helpers). */
export function notFound(): never {
  throw new Error("not found");
}
