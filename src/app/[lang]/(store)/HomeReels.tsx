"use client";

// Home: Instagram reels as a sideways strip. The reel nearest the middle of the strip is the active
// one: it grows, plays muted on a loop, and is the only video that downloads until it is chosen.
// Swipe, the arrows or a tap on a side reel bring another one to the middle. Nothing plays while the
// strip is off screen or when the visitor prefers reduced motion (then the play button starts it).

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { home } from "@/i18n/home";
import { SITE } from "@/lib/brand";
import type { Reel } from "@/lib/reels";

export function HomeReels({ reels }: { reels: Reel[] }) {
  const lang = useLang();
  const t = home[lang].reels;
  const track = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  // Opens on the middle reel, so there are reels on both sides of it.
  const [active, setActive] = useState(() => Math.floor(reels.length / 2));
  const start = useRef(active);
  const [inView, setInView] = useState(false);
  // Posters and the first video are only fetched once the visitor scrolls near the strip.
  const [near, setNear] = useState(false);
  const [muted, setMuted] = useState(true);
  const [calm, setCalm] = useState(false);
  // Which reel the visitor paused (normal) or started by hand (reduced motion); moving to another
  // reel resets this, so a newly centred reel autoplays again.
  const [toggled, setToggled] = useState<number | null>(null);
  const paused = calm ? toggled !== active : toggled === active;
  const setPaused = (p: boolean) => setToggled(calm ? (p ? null : active) : p ? active : null);

  // Reduced motion: no autoplay, the visitor starts each reel.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setCalm(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    const ahead = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        ahead.disconnect();
      },
      { rootMargin: "700px 0px" },
    );
    ahead.observe(el);
    return () => {
      io.disconnect();
      ahead.disconnect();
    };
  }, []);

  // The active card is the one whose centre is closest to the strip's centre.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0;
      let gap = Infinity;
      el.querySelectorAll<HTMLElement>("[data-reel]").forEach((card, i) => {
        const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid);
        if (d < gap) {
          gap = d;
          best = i;
        }
      });
      setActive((prev) => (prev === best ? prev : best));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(pick);
    };
    const first = el.querySelectorAll<HTMLElement>("[data-reel]")[start.current];
    if (first) el.scrollLeft = first.offsetLeft + first.offsetWidth / 2 - el.clientWidth / 2;
    pick();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Only the active reel plays, and only while the strip is visible and not paused by the visitor.
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === active && inView && !paused) {
        v.muted = muted;
        // AbortError only means the visitor moved on before the reel had loaded; that is not a pause.
        v.play().catch((e: unknown) => {
          if (!(e instanceof DOMException && e.name === "AbortError")) setToggled(calm ? null : active);
        });
      } else {
        v.pause();
        if (i !== active) v.muted = true;
      }
    });
  }, [active, inView, near, paused, muted, calm]);

  const go = useCallback((i: number) => {
    const el = track.current;
    const card = el?.querySelectorAll<HTMLElement>("[data-reel]")[i];
    if (!el || !card) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const last = reels.length; // index of the "more on Instagram" card

  return (
    <section className="section reels" aria-labelledby="reels-title">
      <div className="wrap">
        <div className="section-head">
          <div data-reveal="stagger">
            <p className="eyebrow">{t.eyebrow}</p>
            <h2 id="reels-title">{t.title}</h2>
          </div>
          <a className="link-arrow" href={SITE.instagram} rel="noopener">
            {t.follow}
          </a>
        </div>
      </div>

      <div className="reels-stage">
        <div className="reels-track" ref={track} role="list">
          {reels.map((r, i) => {
            const on = i === active;
            return (
              <article key={r.slug} className={`reel${on ? " is-on" : ""}`} data-reel role="listitem" aria-current={on ? "true" : undefined}>
                <div className="reel-frame">
                  <video
                    ref={(v) => {
                      videos.current[i] = v;
                    }}
                    src={near ? r.src : undefined}
                    poster={near ? r.poster : undefined}
                    muted
                    loop
                    playsInline
                    preload={on ? "metadata" : "none"}
                    aria-label={r.title[lang]}
                    onClick={() => (on ? setPaused(!paused) : go(i))}
                  />
                  {!on && (
                    <button type="button" className="reel-pick" onClick={() => go(i)} aria-label={r.title[lang]}>
                      <Icon name="play" />
                    </button>
                  )}
                  {on && paused && (
                    // The small button below does the same for keyboards and screen readers.
                    <button type="button" className="reel-pick" onClick={() => setPaused(false)} tabIndex={-1} aria-hidden="true">
                      <Icon name="play" />
                    </button>
                  )}
                  {on && (
                    <button type="button" className="reel-sound reel-toggle" onClick={() => setPaused(!paused)} aria-label={paused ? t.play : t.pause}>
                      {paused ? <Icon name="play" /> : <PauseIcon />}
                    </button>
                  )}
                  {on && (
                    <button type="button" className="reel-sound" onClick={() => setMuted((m) => !m)} aria-label={muted ? t.sound : t.mute} aria-pressed={!muted}>
                      <SoundIcon off={muted} />
                    </button>
                  )}
                  <span className="reel-len">{fmtLen(r.seconds)}</span>
                </div>
                <div className="reel-meta">
                  <p>{r.title[lang]}</p>
                  <a href={r.ig} rel="noopener" tabIndex={on ? 0 : -1}>
                    <Icon name="instagram" /> {t.onInsta}
                  </a>
                </div>
              </article>
            );
          })}
          <article className={`reel reel-more${active === last ? " is-on" : ""}`} data-reel role="listitem">
            <a className="reel-frame" href={SITE.instagram} rel="noopener">
              <Icon name="instagram" />
              <b>{t.more}</b>
              <span>@indyugcoldpressedoils</span>
            </a>
          </article>
        </div>
        {/* Arrows sit on the left and right edges of the middle reel, over the strip */}
        <button type="button" className="reels-arrow is-prev" onClick={() => go(Math.max(0, active - 1))} disabled={active === 0} aria-label={t.prev}>
          <Icon name="arrow" />
        </button>
        <button type="button" className="reels-arrow is-next" onClick={() => go(Math.min(last, active + 1))} disabled={active === last} aria-label={t.next}>
          <Icon name="arrow" />
        </button>
      </div>
    </section>
  );
}

function fmtLen(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M7 5.5h3.2v13H7zM13.8 5.5H17v13h-3.2z" />
    </svg>
  );
}

function SoundIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      {off ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />}
    </svg>
  );
}
