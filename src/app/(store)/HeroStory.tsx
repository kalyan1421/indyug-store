"use client";

// Home hero scroll story. The section is split into one chapter per oil. In each chapter the bottle
// holds still facing you (time to read), then makes one full turn; the oil and label swap at the
// half-turn, while the label faces away. three.js loads only after first paint, on capable devices.

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { OilMeta } from "@/components/three/PackViewer";

export type StoryOil = { slug: string; name: string; te: string; tint: string; use: string; from: string };

const HOLD = 0.55; // share of each chapter spent facing forward
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function HeroStory({
  oils,
  meta,
  pressedOn,
  copy,
}: {
  oils: StoryOil[];
  meta: OilMeta[];
  pressedOn: Record<string, string>;
  copy: ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(0);
  const [is3d, setIs3d] = useState(false);
  const [no3d, setNo3d] = useState(false);
  const [cueGone, setCueGone] = useState(false);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    // .no3d (store.css) collapses the sticky scroll chapters back to a normal hero.
    const fallback = () => {
      document.documentElement.classList.add("no3d");
      setNo3d(true);
    };

    async function start() {
      const { canRun3D } = await import("@/components/three/capability");
      if (!canRun3D()) return fallback();
      await document.fonts?.ready;
      const { mountPack } = await import("@/components/three/bottle3d.js");
      if (disposed || !canvas.current) return;
      const phone = matchMedia("(max-width: 899px)");
      const pack = await mountPack(canvas.current, {
        slug: oils[0].slug,
        size: "1l",
        oils: meta,
        fillOnStart: true,
        autoRotate: false,
        pressedOn: (s: string) => pressedOn[s] ?? null,
        padTop: 0.06,
        padBottom: () => (phone.matches ? 0.46 : 0.08),
        offsetX: () => (phone.matches ? 0 : 0.17), // keep the caption card clear of the bottle
        onReady: () => setIs3d(true),
      });
      if (disposed) return pack.dispose();
      const onPhone = () => pack.refit();
      phone.addEventListener("change", onPhone);

      let current = 0,
        swapping = false,
        queued: number | null = null;
      const swapTo = async (i: number) => {
        if (i === current) return;
        if (swapping) {
          queued = i;
          return;
        }
        swapping = true;
        current = i;
        setShown(i);
        await pack.swapOil(oils[i].slug);
        swapping = false;
        if (queued !== null && queued !== current) {
          const q = queued;
          queued = null;
          swapTo(q);
        } else queued = null;
      };

      const n = oils.length;
      const onScroll = () => {
        const el = section.current!;
        const r = el.getBoundingClientRect();
        const total = el.offsetHeight - innerHeight;
        const p = Math.min(0.9999, Math.max(0, -r.top / Math.max(1, total)));
        const x = p * n,
          i = Math.floor(x),
          u = x - i;
        const k = i < n - 1 ? ease(Math.max(0, (u - HOLD) / (1 - HOLD))) : 0; // no spin in the last chapter
        pack.setTurn(-(i + k) * Math.PI * 2);
        swapTo(k >= 0.5 ? Math.min(n - 1, i + 1) : i);
        setCueGone(p > 0.03);
      };
      addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      cleanup = () => {
        removeEventListener("scroll", onScroll);
        phone.removeEventListener("change", onPhone);
        pack.dispose();
      };
    }

    // three.js (~500 KB) never competes with the first screen. Phones and tablets start it on the
    // shopper's first scroll or tap (the film plays until then); desktops start once the page has
    // loaded and the browser is idle.
    let started = false;
    const kick = () => {
      if (started || disposed) return;
      started = true;
      unlisten();
      start().catch(fallback);
    };
    const events = ["scroll", "pointerdown", "touchstart", "keydown"] as const;
    const unlisten = () => events.forEach((e) => removeEventListener(e, kick));
    events.forEach((e) => addEventListener(e, kick, { once: true, passive: true }));
    let idle: number | undefined;
    const onLoad = () => {
      if (matchMedia("(min-width: 900px) and (pointer: fine)").matches)
        idle = (window.requestIdleCallback as typeof requestIdleCallback | undefined)?.(kick, { timeout: 3000 }) ?? window.setTimeout(kick, 1500);
    };
    if (document.readyState === "complete") onLoad();
    else addEventListener("load", onLoad, { once: true });
    return () => {
      disposed = true;
      unlisten();
      removeEventListener("load", onLoad);
      if (idle !== undefined) {
        window.cancelIdleCallback?.(idle);
        clearTimeout(idle);
      }
      cleanup();
      document.documentElement.classList.remove("no3d");
    };
  }, [oils, meta, pressedOn]);

  const o = oils[shown];
  return (
    <section
      ref={section}
      className={`hero3${is3d ? " is-3d" : ""}`}
      style={{ "--c": o.tint } as React.CSSProperties}
      aria-labelledby="hero-title"
    >
      <div className="hero3-stick">
        <div className="hero3-bg" />
        <div className="wrap">
          <div className="hero3-copy">{copy}</div>
          <div className="hero3-stage">
            {!no3d && <canvas ref={canvas} aria-label="A 3D INDYUG bottle filling with oil; it turns as you scroll" style={{ opacity: is3d ? 1 : 0, transition: "opacity .6s" }} />}
            {!is3d && (
              <div className="hero3-fallback">
                <div className="arch">
                  <video autoPlay muted loop playsInline preload="metadata" poster="/video/hero-press.jpg">
                    <source src="/video/hero-press.mp4" type="video/mp4" />
                  </video>
                </div>
                <p className="note-ai" style={{ textAlign: "center" }}>
                  Illustrative film, partly AI-generated
                </p>
              </div>
            )}
            <div className="hero3-oil in" key={o.slug} aria-live="polite">
              <span className="hc-n">
                {String(shown + 1).padStart(2, "0")} / {String(oils.length).padStart(2, "0")}
              </span>
              <b>{o.name}</b>
              <span className="hc-te" lang="te">
                {o.te}
              </span>
              <span className="hc-use">{o.use}</span>
              <span className="hc-row">
                <span className="hc-price">from {o.from}/L</span>
                <Link href={`/oils/${o.slug}`}>View oil</Link>
              </span>
            </div>
          </div>
        </div>
        <div className="hero3-dots" aria-hidden="true">
          {oils.map((x, i) => (
            <i key={x.slug} style={{ "--c": x.tint } as React.CSSProperties} className={i === shown ? "on" : undefined} />
          ))}
        </div>
        <span className={`scroll-cue${cueGone ? " gone" : ""}`} aria-hidden="true">
          Scroll to turn the bottle
        </span>
      </div>
    </section>
  );
}
