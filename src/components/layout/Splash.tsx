"use client";

import { useEffect, useRef, useState } from "react";
import { SPLASH_KEY } from "./splash-gate";

declare global {
  interface Window {
    __splashTimer?: number;
  }
}

type Logo = typeof import("./splash-logo");

// First visit per session (splash-gate.ts): a drop falls, lands, sprouts its two leaves, the word grows out
// of it, then the whole logo flies into the header logo and the page fades in. A click or key skips to the
// flight. The logo and gsap load only when the splash plays.
const MARK_SCALE = 1.4;
const MARK_OFFSET = 21.6; // the mark's centre sits 21.6% of the logo's width right of its centre
const DROP_X = 343; // the drop's centre line, in SVG units
const LETTERS: [string, number, number][] = [
  // part, centre x in SVG units, delay
  ["y", 247, 0],
  ["g", 443, 0],
  ["d", 161, 0.07],
  ["n", 72, 0.14],
  ["i", 8, 0.21],
];

export function Splash() {
  const [logo, setLogo] = useState<Logo | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const skip = useRef<() => void>(undefined);

  useEffect(() => {
    if (!document.documentElement.classList.contains("splash-on")) return;
    let live = true;
    import("./splash-logo").then((m) => live && setLogo(m));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!logo || !svg.current) return;
    const html = document.documentElement;
    clearTimeout(window.__splashTimer);
    let tl: ReturnType<typeof import("gsap").gsap.timeline> | undefined;
    let live = true;

    const onKey = () => skip.current?.();
    const reveal = () => {
      html.classList.add("splash-done");
      html.classList.remove("splash-on");
      // outlives this effect: the splash unmounts before the page has finished fading in
      setTimeout(() => html.classList.remove("splash-done"), 600);
    };
    const finish = () => {
      try {
        sessionStorage.setItem(SPLASH_KEY, "1");
      } catch {}
      setLogo(null);
    };

    import("gsap").then(({ gsap }) => {
      if (!live || !svg.current) return;
      const q = gsap.utils.selector(svg.current);
      const el = svg.current;
      tl = gsap.timeline({ onComplete: finish });
      const run = tl;
      skip.current = () => run.time() < run.labels.fly && run.seek("fly");

      // The drop falls into the mark's place; its top half trails the cup by a few frames
      // Starts as only the mark, larger and centred; the svg stays hidden until this first state is set
      gsap.set(el, { xPercent: -MARK_OFFSET * MARK_SCALE, scale: MARK_SCALE });
      tl.fromTo(q(".s-cup"), { y: -560 }, { y: 0, duration: 0.5, ease: "power2.in" }, 0);
      tl.fromTo(q(".s-top"), { y: -560 }, { y: 0, duration: 0.5, ease: "power2.in" }, 0.04);

      // Impact: squash, settle on a spring, and a ripple under it
      tl.fromTo(q(".s-drop"), { scaleX: 1, scaleY: 1, svgOrigin: "336.5 209" }, { scaleX: 1.07, scaleY: 0.9, duration: 0.08, ease: "power2.out", svgOrigin: "336.5 209" }, 0.5);
      tl.to(q(".s-drop"), { scaleX: 1, scaleY: 1, duration: 0.45, ease: "elastic.out(1, 0.55)", svgOrigin: "336.5 209" }, 0.58);
      tl.fromTo(
        q(".s-ripple"),
        { opacity: 0.7, scale: 0.3, svgOrigin: "336.5 210" },
        { opacity: 0, scale: 1.7, duration: 0.7, ease: "expo.out", svgOrigin: "336.5 210", immediateRender: false },
        0.51,
      );

      // The leaves grow from their stems
      tl.fromTo(q(".s-leafL"), { scale: 0, rotation: -30, svgOrigin: "336 89" }, { scale: 1, rotation: 0, duration: 0.5, ease: "back.out(1.4)", svgOrigin: "336 89" }, 0.6);
      tl.fromTo(q(".s-leafR"), { scale: 0, rotation: 25, svgOrigin: "340 78" }, { scale: 1, rotation: 0, duration: 0.55, ease: "back.out(1.4)", svgOrigin: "340 78" }, 0.72);

      // Pull back to the full logo while the word grows out of the drop
      tl.to(el, { xPercent: 0, scale: 1, duration: 0.75, ease: "power2.inOut" }, 1.15);
      for (const [part, cx, delay] of LETTERS) {
        tl.fromTo(q(`.s-${part}`), { opacity: 0, x: (DROP_X - cx) * 0.35 }, { opacity: 1, x: 0, duration: 0.65, ease: "expo.out" }, 1.35 + delay);
      }

      // Fly into the header logo; measured when the flight starts, so a resize before then is fine
      const target = () => document.querySelector(".site-header .brand img")?.getBoundingClientRect();
      const from = () => el.getBoundingClientRect();
      tl.addLabel("fly", 2.45);
      tl.to(
        el,
        {
          x: () => {
            const t = target();
            const f = from();
            return t ? t.left + t.width / 2 - (f.left + f.width / 2) : 0;
          },
          y: () => {
            const t = target();
            const f = from();
            return t ? t.top + t.height / 2 - (f.top + f.height / 2) : 0;
          },
          scale: () => {
            const t = target();
            return t ? t.width / from().width : 0.2;
          },
          duration: 0.8,
          ease: "power3.inOut",
        },
        "fly",
      );
      tl.call(reveal, [], "fly+=0.5");
      gsap.set(el, { visibility: "visible" });
    });

    addEventListener("keydown", onKey);
    return () => {
      live = false;
      tl?.kill();
      removeEventListener("keydown", onKey);
      html.classList.remove("splash-on");
    };
  }, [logo]);

  if (!logo) return null;
  const parts = (name: string) =>
    logo.LOGO_PARTS[name].map((p, i) => <path key={i} d={p.d} className={p.tone} />);
  return (
    <div className="splash" aria-hidden="true" onClick={() => skip.current?.()}>
      <svg ref={svg} viewBox={logo.LOGO_VIEWBOX}>
        <ellipse className="s-ripple" cx="336.5" cy="210" rx="70" ry="9" opacity="0" />
        {LETTERS.map(([part]) => (
          <g key={part} className={`s-${part}`} opacity="0">
            {parts(part)}
          </g>
        ))}
        <g className="s-drop">
          <g className="s-top">{parts("dropTop")}</g>
          <g className="s-cup">{parts("dropCup")}</g>
        </g>
        <g className="s-leafL">{parts("leafL")}</g>
        <g className="s-leafR">{parts("leafR")}</g>
      </svg>
    </div>
  );
}
