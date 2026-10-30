// Add-to-basket motion: the bottle lifts off its product photo, arcs over and drops into the floating
// basket (FloatingBasket.tsx), which bounces as it lands. The basket's own copy of that pack is hidden
// while this one is in the air. Decorative: the toast announces the add. Reduced motion: no flight.

import type { Product } from "@/lib/types";
import { cutoutOf } from "./FloatingBasket";

/** The product photo nearest the tapped button, where the bottle lifts off from. */
function sourceRect(from?: HTMLElement | null): DOMRect | null {
  let n: HTMLElement | null | undefined = from;
  for (let depth = 0; n && depth < 6; depth++, n = n.parentElement) {
    const img = n.querySelector("img");
    const r = img?.getBoundingClientRect();
    if (r && r.width > 20 && r.bottom > 0 && r.top < innerHeight) return r;
  }
  return from?.getBoundingClientRect() ?? null;
}

function bounce(basket: Element) {
  basket.querySelector(".fb-front")?.animate([{ transform: "none" }, { transform: "scaleY(.9) translateY(4px)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
  basket.querySelector(".fb-count")?.animate([{ transform: "scale(.4)" }, { transform: "scale(1.25)" }, { transform: "none" }], { duration: 360, easing: "ease-out" });
}

export function flyToBasket(product: Product, size: string, image: string | null | undefined, from?: HTMLElement | null) {
  const src = sourceRect(from);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // wait a frame so React has drawn the basket (it appears with the first item) and the new pack in it
  requestAnimationFrame(() => {
    const basket = document.querySelector<HTMLElement>("[data-float-basket]");
    if (!basket) return;
    if (still || !src || !image) return bounce(basket);
    const lane = basket.querySelector<HTMLElement>(".fb-fly")!;
    const landed = basket.querySelector<HTMLElement>(`[data-line="${product.slug}-${size}"]`);
    if (landed) landed.style.visibility = "hidden";

    const item = document.createElement("img");
    item.className = "fb-item";
    item.alt = "";
    item.style.setProperty("--c", product.tint);
    item.style.setProperty("--x", landed?.style.getPropertyValue("--x") || "0px");
    item.style.setProperty("--r", landed?.style.getPropertyValue("--r") || "0deg");
    const cut = cutoutOf(image);
    const frame = () => {
      item.onerror = null;
      item.classList.add("framed");
      item.src = image;
    };
    if (cut) {
      item.src = cut;
      item.onerror = frame;
    } else frame();
    lane.append(item);

    // fly in the basket's own coordinates: from the photo, up over an arc, down into the basket
    const home = lane.getBoundingClientRect();
    const dx = src.left + src.width / 2 - home.left;
    const dy = src.top + src.height / 2 - (home.top + 36);
    const s0 = Math.min(2.4, Math.max(1, src.height / 72));
    const peak = Math.min(dy, 0) - 120;
    item.animate(
      [
        { transform: `translate(calc(var(--x) + ${dx}px), ${dy}px) scale(${s0})`, opacity: 0.2 },
        { transform: `translate(calc(var(--x) + ${dx * 0.35}px), ${peak}px) rotate(-12deg) scale(1.15)`, opacity: 1, offset: 0.45 },
        { transform: "translate(var(--x), -46px) rotate(var(--r))", offset: 0.82 },
        { transform: "translate(var(--x), 0) rotate(var(--r))" },
      ],
      { duration: 900, easing: "cubic-bezier(.45,.05,.4,1)" },
    ).onfinish = () => {
      item.remove();
      if (landed) landed.style.visibility = "";
      bounce(basket);
    };
  });
}
