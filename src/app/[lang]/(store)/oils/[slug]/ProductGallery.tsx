"use client";

// A swipeable image set under the product's "look closer" strip. Slides are native scroll-snap (no library);
// only the first image loads eagerly, the rest load as they scroll near. Thumbnails jump to a slide.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export type GallerySlide = { src: string; alt: string };

export function ProductGallery({ slides, label, prev, next }: { slides: GallerySlide[]; label: string; prev: string; next: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [i, setI] = useState(0);

  // keep the highlighted thumbnail in step with the slide the shopper has swiped to
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setI(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const to = (n + slides.length) % slides.length;
    el.scrollTo({ left: to * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section className="wrap pgal" aria-roledescription="carousel" aria-label={label}>
      <h2 className="pgal-title">{label}</h2>
      <div className="pgal-stage">
        <ul className="pgal-track" ref={track} tabIndex={0} aria-live="off">
          {slides.map((s, n) => (
            <li key={s.src} aria-roledescription="slide" aria-label={`${n + 1} / ${slides.length}`}>
              <Image src={s.src} alt={s.alt} width={1500} height={1500} sizes="(min-width: 900px) 560px, 92vw" priority={false} loading={n === 0 ? "eager" : "lazy"} />
            </li>
          ))}
        </ul>
        <button type="button" className="pgal-arrow prev" aria-label={prev} onClick={() => go(i - 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" className="pgal-arrow next" aria-label={next} onClick={() => go(i + 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
      <ul className="pgal-thumbs">
        {slides.map((s, n) => (
          <li key={s.src}>
            <button type="button" aria-label={`${n + 1} / ${slides.length}`} aria-current={n === i} onClick={() => go(n)}>
              <Image src={s.src} alt="" width={64} height={64} sizes="64px" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
