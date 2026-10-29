"use client";

// How it's made, scrubbed by scroll: seeds drop, the press turns, oil pours, the bottle fills and the
// pressing date appears. GSAP loads only when the section is near the viewport.

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const STEPS = [
  { n: "01 · Seed", h: "Cleaned by hand", p: "Seeds are sorted and cleaned before they go into the press." },
  { n: "02 · Press", h: "Turned slowly", p: "The press turns slowly and stays below about 45 °C. No heat, no solvents." },
  { n: "03 · Settle", h: "Rested and filtered", p: "The oil rests and is filtered. Nothing is bleached or deodorised." },
  { n: "04 · Bottle", h: "Dated and delivered", p: "Bottled with the pressing date, delivered by our own team." },
];

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function GanugaScene({ pressedOn }: { pressedOn: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [scrubStep, setStep] = useState(0);
  // Reduced motion: show the finished scene. Otherwise these attributes stay constant so React never
  // overwrites what GSAP is animating.
  const still = useSyncExternalStore(subscribeReduced, () => matchMedia(REDUCED).matches, () => false);
  const step = still ? 3 : scrubStep;

  useEffect(() => {
    if (still) return;
    let ctx: { revert: () => void } | undefined;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
        gsap.registerPlugin(ScrollTrigger);
        ctx = gsap.context(() => {
          gsap
            .timeline({
              scrollTrigger: {
                trigger: root.current,
                start: "top 70%",
                end: "bottom 45%",
                scrub: 0.6,
                onUpdate: (st) => setStep(Math.min(3, Math.floor(st.progress * 4))),
              },
            })
            .fromTo("#g-seeds", { y: -40, opacity: 0 }, { y: 150, opacity: 1, duration: 1, ease: "power1.in" })
            .to("#g-seeds", { opacity: 0, duration: 0.3 }, ">-.2")
            .to("#g-pestle", { rotation: 8, transformOrigin: "50% 100%", duration: 0.4, yoyo: true, repeat: 3, ease: "sine.inOut" }, 0.6)
            .to("#g-beam", { scaleX: 0.35, transformOrigin: "50% 50%", duration: 0.4, yoyo: true, repeat: 3, ease: "sine.inOut" }, 0.6)
            .to("#g-stream", { strokeDashoffset: 0, duration: 0.6, ease: "none" }, 1.2)
            .to("#g-fill", { attr: { y: 300 }, duration: 1, ease: "power1.out" }, 1.4)
            .to("#g-date", { opacity: 1, duration: 0.3 }, 2.2);
        }, root);
      },
      { rootMargin: "300px" },
    );
    if (root.current) io.observe(root.current);
    return () => {
      io.disconnect();
      ctx?.revert();
    };
  }, [still]);

  return (
    <div className="wrap ganuga" ref={root}>
      <div style={{ display: "grid", gap: 18 }}>
        <p className="eyebrow">How it&apos;s made</p>
        <h2 id="process-title">Seed in. Oil out. Nothing else.</h2>
        <div className="steps" style={{ gridTemplateColumns: "1fr" }}>
          {STEPS.map((s, i) => (
            <div key={s.n} className={`step gstep${i <= step ? " on" : ""}`}>
              <span className="step-num">{s.n}</span>
              <h3>{s.h}</h3>
              <p className="muted">{s.p}</p>
            </div>
          ))}
        </div>
        <Link className="link-arrow" href="/how-its-made">
          The full process
        </Link>
      </div>
      <svg viewBox="0 0 420 440" role="img" aria-label="A wooden ganuga pressing seeds, with oil pouring into a bottle">
        <defs>
          <linearGradient id="wd" x1="0" x2="1">
            <stop offset="0" stopColor="#5a3b22" />
            <stop offset=".5" stopColor="#8a5a32" />
            <stop offset="1" stopColor="#4a2f1a" />
          </linearGradient>
          <linearGradient id="ol" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2c548" />
            <stop offset="1" stopColor="#c88a1c" />
          </linearGradient>
          <clipPath id="btl">
            <path d="M318 250h24v22c14 8 20 20 20 34v100c0 8-6 14-14 14h-36c-8 0-14-6-14-14V306c0-14 6-26 20-34z" />
          </clipPath>
        </defs>
        <ellipse cx="200" cy="420" rx="190" ry="14" fill="rgba(0,0,0,.35)" />
        <g id="g-seeds" fill="#e3b46a">
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse key={i} cx={150 + ((i * 37) % 90)} cy={40 + ((i * 23) % 50)} rx="6" ry="4" />
          ))}
        </g>
        <path d="M95 190h170l-22 220H117z" fill="url(#wd)" />
        <path d="M95 190h170v16H95z" fill="#3a2414" />
        <g id="g-beam">
          <rect x="40" y="96" width="280" height="14" rx="7" fill="#6b4426" />
        </g>
        <g id="g-pestle">
          <rect x="171" y="60" width="18" height="200" rx="8" fill="#7a4e2c" />
          <rect x="164" y="54" width="32" height="16" rx="5" fill="#3a2414" />
        </g>
        <path d="M243 350h40v10h-40z" fill="#3a2414" />
        <path id="g-stream" d="M283 356 C300 360 314 380 330 300" fill="none" stroke="url(#ol)" strokeWidth="6" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={still ? 0 : 1} />
        <g clipPath="url(#btl)">
          <rect x="290" y="250" width="80" height="170" fill="rgba(243,233,218,.12)" />
          <rect id="g-fill" x="290" y={still ? 300 : 420} width="80" height="170" fill="url(#ol)" />
        </g>
        <path d="M318 250h24v22c14 8 20 20 20 34v100c0 8-6 14-14 14h-36c-8 0-14-6-14-14V306c0-14 6-26 20-34z" fill="none" stroke="#f3e9da" strokeOpacity=".7" strokeWidth="2" />
        <rect x="316" y="240" width="28" height="12" rx="3" fill="#f3c300" />
        <text x="330" y="372" fill="#f3e9da" style={{ fontFamily: "var(--body)" }} fontSize="9" textAnchor="middle" id="g-date" opacity={still ? 1 : 0}>
          {pressedOn.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}
