"use client";

// How it's made: the press film in an arch beside the four steps. The step nearest the middle of the screen
// lights up as you scroll; the film plays only while it's on screen. Reduced motion: poster only, all steps lit.

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { useHref, useLang } from "@/components/LangProvider";
import { home } from "@/i18n/home";

// one icon per step; the words are in i18n/home.ts (process.steps), in the same order
const ICONS: IconName[] = ["leaf", "therm", "drop", "truck"];

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function GanugaScene({ pressedOn, batch }: { pressedOn: string; batch: string }) {
  const t = home[useLang()].process;
  const href = useHref();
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
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 id="process-title">{t.title}</h2>
        </div>
        <div className="g-intro">
          <p className="lede">{t.lede}</p>
          <Link className="link-arrow" href={href("/how-its-made")}>
            {t.full}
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
              <b>{t.temp}</b>
              <span>{t.tempText}</span>
            </p>
          </div>
          <div className="arch">
            <video ref={film} muted loop playsInline preload="none" poster="/video/hero-press.jpg" aria-label={t.film}>
              <source src="/video/hero-press.mp4" type="video/mp4" />
            </video>
            <div className="g-batch">
              <small>{t.latest(batch)}</small>
              <b>{t.pressedOn(pressedOn)}</b>
            </div>
          </div>
        </div>

        <ol className="g-steps" ref={steps}>
          {t.steps.map((s, i) => (
            <li key={i} className={still || i === active ? "on" : undefined}>
              <span className="g-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3>
                  <Icon name={ICONS[i]} /> {s.h}
                </h3>
                <p>{s.p}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <ul className="g-proof">
        {t.proof.map((x) => (
          <li key={x.b}>
            <b>{x.b}</b>
            <span>{x.s}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
