"use client";

import { useEffect } from "react";

// One observer for the whole store. Marks elements as they enter the viewport (store.css does the motion):
//   data-reveal="up"      the element rises in
//   data-reveal="stagger" each child rises in; children entering together follow each other by --stagger
//   data-reveal="lines"   a heading whose .line > span rows slide up out of a mask
//   data-reveal="wipe"    an image frame wipes open from the bottom while its image settles
//   data-parallax="0.1"   the element drifts at 10% of scroll speed while on screen
// New pages and late content are picked up by a MutationObserver. Reduced motion: nothing hides, nothing drifts.

const REVEAL = "[data-reveal]";
const PARALLAX = "[data-parallax]";

// This effect runs once the layout hydrates, but a streamed page can hydrate later. Touching the class or
// style of an element React hasn't claimed yet is a hydration mismatch, so wait (up to ~3 s) for React's
// fiber key on the node before marking it.
const hydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber$"));
function whenHydrated(el: Element, fn: () => void, tries = 180) {
  if (tries <= 0 || hydrated(el)) fn();
  else requestAnimationFrame(() => whenHydrated(el, fn, tries - 1));
}

export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.classList.add("reveal-ready");

    let batch = 0;
    let batchFrame = 0;
    // A wipe starts fully clipped, and the observer counts the target's own clip-path, so a wipe is
    // watched through its parent instead.
    const proxyOf = new Map<Element, Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          const el = (proxyOf.get(e.target) ?? e.target) as HTMLElement;
          const i = String(Math.min(batch++, 5)); // cap, so a full grid never waits long
          whenHydrated(el, () => {
            el.style.setProperty("--i", i);
            el.classList.add("is-in");
          });
        }
        cancelAnimationFrame(batchFrame);
        batchFrame = requestAnimationFrame(() => (batch = 0));
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    const drifting = new Set<HTMLElement>();
    const pio = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) drifting.add(e.target as HTMLElement);
        else drifting.delete(e.target as HTMLElement);
      }
    });
    let frame = 0;
    const drift = () => {
      frame = 0;
      const vh = innerHeight;
      for (const el of drifting) {
        const r = el.getBoundingClientRect();
        const centre = (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1 across the screen
        el.style.translate = `0 ${(-centre * Number(el.dataset.parallax) * 100).toFixed(2)}%`;
      }
    };
    const onScroll = () => (frame ||= requestAnimationFrame(drift));

    const seen = new WeakSet<Element>();
    const scan = (scope: ParentNode) => {
      scope.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        if (el.dataset.reveal === "wipe" && el.parentElement) {
          proxyOf.set(el.parentElement, el);
          io.observe(el.parentElement);
          return;
        }
        const targets = el.dataset.reveal === "stagger" ? [...el.children] : [el];
        // a box-less element (display: contents) never intersects, so show it at once
        for (const t of targets) {
          if (getComputedStyle(t).display === "contents") whenHydrated(t, () => t.classList.add("is-in"));
          else io.observe(t);
        }
      });
      scope.querySelectorAll<HTMLElement>(PARALLAX).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        pio.observe(el);
      });
    };
    scan(document);
    const mo = new MutationObserver((list) => {
      for (const m of list) m.addedNodes.forEach((n) => n instanceof Element && scan(n.parentNode ?? n));
    });
    mo.observe(document.body, { childList: true, subtree: true });
    addEventListener("scroll", onScroll, { passive: true });
    drift();

    return () => {
      io.disconnect();
      pio.disconnect();
      mo.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      root.classList.remove("reveal-ready");
    };
  }, []);
  return null;
}
