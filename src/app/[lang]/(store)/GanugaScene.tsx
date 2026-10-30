"use client";

// How it's made: the press film in an arch beside the four steps. The step nearest the middle of the screen
// lights up as you scroll; the film plays only while it's on screen. Reduced motion: poster only, all steps lit.

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/components/Icon";

const STEPS: { n: string; icon: IconName; h: string; p: string }[] = [
  { n: "01", icon: "leaf", h: "Cleaned by hand", p: "Seeds are sorted and cleaned before they go into the press." },
  { n: "02", icon: "therm", h: "Turned slowly", p: "The press turns slowly and stays below about 45 °C. No heat, no solvents." },
  { n: "03", icon: "drop", h: "Rested and filtered", p: "The oil rests and is filtered. Nothing is bleached or deodorised." },
  { n: "04", icon: "truck", h: "Dated and delivered", p: "Bottled with the pressing date, delivered by our own team." },
];

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function GanugaScene({ pressedOn, batch }: { pressedOn: string; batch: string }) {
  const steps = useRef<HTMLOListElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(0);
  const still = useSyncExternalStore(subscribeReduced, () => matchMedia(REDUCED).matches, () => false);

  useEffect(() => {
    if (still || !steps.current) return;
    const items = [...steps.current.children];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(items.indexOf(e.target));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [still]);

  useEffect(() => {
    const v = film.current;
    if (still || !v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, [still]);

  return (
    <div className="wrap ganuga">
      <div className="g-head">
        <div style={{ display: "grid", gap: 14 }}>
          <p className="eyebrow">How it&apos;s made</p>
          <h2 id="process-title">Seed in. Oil out. Nothing else.</h2>
        </div>
        <div className="g-intro">
          <p className="lede">A wooden ganuga turns the seed slowly, so the oil keeps the taste and smell of the seed. Four steps, nothing added.</p>
          <Link className="link-arrow" href="/how-its-made">
            The full process
          </Link>
        </div>
      </div>

      <div className="g-body">
        <div className="g-media">
          {/* floats over the top-left corner of the column, beside the arch's curve */}
          <div className="g-temp">
            <span className="g-temp-icon">
              <Icon name="therm" />
            </span>
            <p>
              <b>Below 45 °C</b>
              <span>Pressing temperature · no added heat</span>
            </p>
          </div>
          <div className="arch">
            <video ref={film} muted loop playsInline preload="none" poster="/video/hero-press.jpg" aria-label="A wooden ganuga pressing oil">
              <source src="/video/hero-press.mp4" type="video/mp4" />
            </video>
            <div className="g-batch">
              <small>Latest batch · {batch}</small>
              <b>Pressed on {pressedOn}</b>
            </div>
          </div>
        </div>

        <ol className="g-steps" ref={steps}>
          {STEPS.map((s, i) => (
            <li key={s.n} className={still || i === active ? "on" : undefined}>
              <span className="g-num" aria-hidden="true">
                {s.n}
              </span>
              <div>
                <h3>
                  <Icon name={s.icon} /> {s.h}
                </h3>
                <p>{s.p}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <ul className="g-proof">
        <li>
          <b>No heat</b>
          <span>Pressed cold, below about 45 °C</span>
        </li>
        <li>
          <b>No solvents</b>
          <span>Never bleached or deodorised</span>
        </li>
        <li>
          <b>Batch-dated</b>
          <span>Every bottle says when it was pressed</span>
        </li>
      </ul>
    </div>
  );
}
