"use client";

// Every picture of the product in one place, beside the name and price: the pack in its arch first (it follows the
// chosen size), then the image set from gallery-data.ts. Slides are native scroll-snap (no library), so phones swipe;
// the pictures after the first load only as they come near. Thumbnails under the stage jump to a slide.

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type GallerySlide = { src: string; alt: string };

export function ProductGallery({
  pack,
  packThumb,
  packKey,
  slides,
  label,
  prev,
  next,
}: {
  pack: ReactNode; // the first slide
  packThumb: ReactNode;
  packKey: string; // when this changes (a new size), show the pack again
  slides: GallerySlide[];
  label: string;
  prev: string;
  next: string;
}) {
  const track = useRef<HTMLUListElement>(null);
  const [i, setI] = useState(0);
  const count = slides.length + 1;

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
    el.scrollTo({ left: ((n + count) % count) * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  // a different size was picked while another picture was showing: bring the pack back into view
  useEffect(() => {
    track.current?.scrollTo({ left: 0 });
  }, [packKey]);

  return (
    <div className="pgal" role="group" aria-roledescription="carousel" aria-label={label}>
      <div className="pgal-stage">
        <ul className="pgal-track" ref={track} tabIndex={count > 1 ? 0 : undefined}>
          <li aria-roledescription="slide" aria-label={`1 / ${count}`}>
            {pack}
          </li>
          {slides.map((s, n) => (
            <li key={s.src} aria-roledescription="slide" aria-label={`${n + 2} / ${count}`}>
              <Image className="pgal-img" src={s.src} alt={s.alt} width={1500} height={1500} sizes="(min-width: 900px) 50vw, 92vw" loading="lazy" />
            </li>
          ))}
        </ul>
        {count > 1 && (
          <>
            <button type="button" className="pgal-arrow prev" aria-label={prev} onClick={() => go(i - 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" className="pgal-arrow next" aria-label={next} onClick={() => go(i + 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </>
        )}
      </div>
      {count > 1 && (
        <ul className="pgal-thumbs" style={{ "--n": count } as React.CSSProperties}>
          {[packThumb, ...slides.map((s) => <Image key={s.src} src={s.src} alt="" width={128} height={128} sizes="72px" />)].map((thumb, n) => (
            <li key={n}>
              <button type="button" aria-label={`${n + 1} / ${count}`} aria-current={n === i} onClick={() => go(n)}>
                {thumb}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
