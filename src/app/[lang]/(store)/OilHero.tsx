"use client";

// Home hero: a colour studio for one everyday oil at a time. Each oil has its own backdrop (STUDIO),
// its seeds and flowers floating at two depths around the bottle (public/hero/oils/<key>-ing.webp),
// and its name set large behind the bottle. It moves on by itself every few seconds: the active
// thumbnail's progress bar is a CSS animation whose end is the cue for the next oil, so pausing is just
// pausing that animation (hover, focus, off screen, a hidden tab, or the pause button).
// Reduced motion: no auto-play, no drift; the thumbnails still work.

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useHref, useLang } from "@/components/LangProvider";
import { home } from "@/i18n/home";

export type HeroOil = { slug: string; name: string; te: string; tint: string; use: string; from: string };

const key = (slug: string) => slug.replace("-oil", "");
// backdrop centre, backdrop edge, and the colour of the big name, per oil
const STUDIO: Record<string, [string, string, string]> = {
  groundnut: ["#f3eed8", "#d9cc9c", "#7d8f45"],
  sesame: ["#f8ecd2", "#e0bb82", "#a8702f"],
  safflower: ["#fdeadb", "#f1ad78", "#cf6a26"],
  mustard: ["#fbf3c4", "#e8cc52", "#8a3324"],
  coconut: ["#eef7f4", "#a8d5cc", "#2b7f78"],
};
const studio = (slug: string) => STUDIO[key(slug)] ?? ["#f4f5f0", "#dcdcd2", "#2b2626"];

const calm = "(prefers-reduced-motion: reduce)";
const onCalmChange = (cb: () => void) => {
  const m = matchMedia(calm);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export function OilHero({ oils, intro, actions }: { oils: HeroOil[]; intro: ReactNode; actions: ReactNode }) {
  const t = home[useLang()].hero;
  const href = useHref();
  const section = useRef<HTMLElement>(null);
  const [cur, setCur] = useState(0);
  const [seen, setSeen] = useState(() => new Set([0, 1, oils.length - 1])); // the first oil and both neighbours
  const [held, setHeld] = useState(false); // hover, focus, off screen or hidden tab
  const [stopped, setStopped] = useState(false); // the shopper chose an oil or pressed pause
  // auto-play only where motion is welcome (and not during server render)
  const auto = useSyncExternalStore(onCalmChange, () => !matchMedia(calm).matches, () => false);

  useEffect(() => {
    const el = section.current!;
    let visible = true;
    const sync = () => setHeld(!visible || document.hidden || el.matches(":hover, :focus-within"));
    const io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), sync()), { threshold: 0.35 });
    io.observe(el);
    const events = ["pointerenter", "pointerleave", "focusin", "focusout"] as const;
    events.forEach((t) => el.addEventListener(t, sync));
    document.addEventListener("visibilitychange", sync);

    // a little pointer depth on desktops: each layer reads --mx/--my (-1…1) at its own rate
    let frame = 0;
    const m = { x: 0, y: 0, tx: 0, ty: 0 };
    const step = () => {
      m.x += (m.tx - m.x) * 0.07;
      m.y += (m.ty - m.y) * 0.07;
      el.style.setProperty("--mx", m.x.toFixed(3));
      el.style.setProperty("--my", m.y.toFixed(3));
      frame = Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      m.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      m.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      frame ||= requestAnimationFrame(step);
    };
    if (matchMedia(`(pointer: fine) and (not ${calm})`).matches) el.addEventListener("pointermove", onMove);
    return () => {
      io.disconnect();
      events.forEach((t) => el.removeEventListener(t, sync));
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  const show = (i: number) => {
    setCur(i);
    setSeen((s) => new Set(s).add(i).add((i + 1) % oils.length)); // fetch the next oil ahead of time
  };
  const playing = auto && !stopped;
  const o = oils[cur];

  // Swiping: a sideways drag (touch or pen) pulls the bottle along and, past 50px, moves to the next or
  // previous oil. Vertical drags stay page scrolls (touch-action: pan-y in store.css). A swipe that
  // started on a link or button doesn't also click it. Trackpads swipe with a sideways wheel.
  const drag = useRef<{ x: number; y: number; dx: number; sideways: boolean | null } | null>(null);
  const swiped = useRef(false);
  const wheel = useRef({ dx: 0, until: 0 });
  const step = (d: number) => {
    setStopped(true);
    show((cur + d + oils.length) % oils.length);
  };
  const pull = (px: number) => {
    section.current!.style.setProperty("--drag", `${px}px`);
    section.current!.classList.toggle("is-dragging", px !== 0);
  };
  const swipe = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") return;
      drag.current = { x: e.clientX, y: e.clientY, dx: 0, sideways: null };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (d.sideways === null && Math.hypot(dx, e.clientY - d.y) > 8) d.sideways = Math.abs(dx) > Math.abs(e.clientY - d.y);
      if (!d.sideways) return;
      d.dx = dx;
      pull(dx * 0.4);
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      pull(0);
      if (!d?.sideways || Math.abs(d.dx) < 50) return;
      swiped.current = true;
      step(d.dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      drag.current = null;
      pull(0);
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
    onWheel: (e: React.WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const w = wheel.current;
      if (e.timeStamp < w.until) return; // one oil per gesture
      w.dx += e.deltaX;
      if (Math.abs(w.dx) < 60) return;
      step(w.dx > 0 ? 1 : -1);
      w.dx = 0;
      w.until = e.timeStamp + 700;
    },
  };
  // the same ingredients image serves both depths: sharp behind the bottle, large and soft in front
  const ingredients = (front: boolean) =>
    oils.map((x, i) =>
      seen.has(i) ? (
        <Image
          key={x.slug}
          className={`st-ing${i === cur ? " is-on" : ""}`}
          src={`/hero/oils/${key(x.slug)}-ing.webp`}
          alt=""
          width={1600}
          height={900}
          sizes={front ? "150vw" : "100vw"}
          preload={i === 0 && !front}
        />
      ) : null,
    );

  return (
    <section
      ref={section}
      className={`studio${held ? " is-held" : ""}`}
      style={{ "--c": o.tint, "--mid": studio(o.slug)[0], "--word": studio(o.slug)[2] } as React.CSSProperties}
      aria-labelledby="hero-title"
      {...swipe}
    >
      <div className="st-scene" aria-hidden="true">
        {oils.map((x, i) => {
          const [mid, edge] = studio(x.slug);
          return <div key={x.slug} className={`st-bg${i === cur ? " is-on" : ""}`} style={{ "--mid": mid, "--edge": edge } as React.CSSProperties} />;
        })}
        <p className="st-word" key={o.slug}>
          {o.name.replace(/ Oil$/, "")}
        </p>
        <div className="st-back">{ingredients(false)}</div>
        <i className="st-shadow" />
        {oils.map((x, i) =>
          seen.has(i) ? (
            <Image
              key={x.slug}
              className={`st-bottle${i === cur ? " is-on" : ""}`}
              src={`/hero/oils/${key(x.slug)}.webp`}
              alt=""
              width={300}
              height={1000}
              sizes="(min-width: 900px) 16vw, 34vw"
              preload={i === 0}
            />
          ) : null,
        )}
        <div className="st-front">{ingredients(true)}</div>
        <div className="st-wash" />
      </div>

      <div className="wrap st-copy">
        <div className="st-intro">
          {intro}
          <div className="st-actions">{actions}</div>
        </div>

        <div className="st-oil">
          <div className="st-info" key={o.slug} aria-live={playing ? "off" : "polite"}>
            <p className="st-name">
              <b>{o.name}</b> <span lang="te">{o.te}</span>
            </p>
            <p className="st-use">{o.use}</p>
            <p className="st-buy">
              <span>{t.from(o.from)}</span>
              <Link className="link-arrow" href={href(`/oils/${o.slug}`)}>
                {t.view}
              </Link>
            </p>
          </div>
          <div className="st-picker">
            <div
              role="group"
              aria-label={t.choose}
              onKeyDown={(e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                e.preventDefault();
                const next = (cur + (e.key === "ArrowRight" ? 1 : -1) + oils.length) % oils.length;
                step(next - cur);
                e.currentTarget.querySelectorAll("button")[next]?.focus();
              }}
            >
              {oils.map((x, i) => (
                <button
                  key={x.slug}
                  type="button"
                  aria-pressed={i === cur}
                  aria-label={x.name}
                  style={{ "--c": x.tint } as React.CSSProperties}
                  onClick={() => {
                    setStopped(true);
                    show(i);
                  }}
                >
                  <Image src={`/hero/oils/${key(x.slug)}.webp`} alt="" width={30} height={100} sizes="30px" />
                  {i === cur && playing && <s key={cur} onAnimationEnd={() => show((cur + 1) % oils.length)} />}
                </button>
              ))}
            </div>
            {auto && (
              <button type="button" className="st-pause" onClick={() => setStopped((v) => !v)} aria-label={stopped ? t.play : t.pause}>
                {stopped ? "▶" : "❚❚"}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
