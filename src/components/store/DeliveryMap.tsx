"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { inr } from "@/lib/sizes";
import { useCart } from "./CartProvider";

// Approximate centre of each served pincode. A zone added in the admin without an entry here
// still works at checkout; it just has no pin on the map until it is added.
const PIN_COORDS: Record<string, [number, number]> = {
  "500074": [17.3457, 78.5522],
  "500079": [17.3425, 78.5285],
  "500035": [17.3615, 78.5435],
  "500060": [17.3688, 78.5247],
  "500070": [17.3285, 78.5605],
  "500068": [17.3625, 78.5665],
  "501505": [17.327, 78.605],
  "500097": [17.3175, 78.5175],
  "500058": [17.2985, 78.5285],
  "500059": [17.3555, 78.5065],
  "500036": [17.372, 78.4995],
  "500039": [17.4005, 78.559],
  "500092": [17.4125, 78.5785],
  "500013": [17.3905, 78.5315],
};
const PRESS: [number, number] = [17.3395, 78.5415]; // Bairamalguda

// Static slippy-map canvas: world pixels at zoom Z, W×H, with the served area's centre at AX across
// (extra map to the west sits behind the copy card). CSS scales it to cover the section; keep AX in sync
// with the canvas translate in store.css.
const Z = 13;
const W = 2050;
const H = 820;
const AX = 0.62;
const CENTER: [number, number] = [17.3555, 78.552];
const TILE = 256;
// OpenStreetMap tiles (free with attribution, fine for a small shop). Swap for a keyed provider if traffic grows.
const TILES = "https://tile.openstreetmap.org";

function world([lat, lng]: [number, number]): [number, number] {
  const n = TILE * 2 ** Z;
  const s = Math.sin((lat * Math.PI) / 180);
  return [((lng + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}
const [cx, cy] = world(CENTER);
const X0 = cx - W * AX;
const Y0 = cy - H / 2;
const view = (p: [number, number]): [number, number] => {
  const [x, y] = world(p);
  return [x - X0, y - Y0];
};
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

const tiles: { key: string; x: number; y: number }[] = [];
for (let ty = Math.floor(Y0 / TILE); ty * TILE < Y0 + H; ty++)
  for (let tx = Math.floor(X0 / TILE); tx * TILE < X0 + W; tx++) tiles.push({ key: `${tx}/${ty}`, x: tx * TILE - X0, y: ty * TILE - Y0 });

/** Convex hull (monotone chain), drawn as the shaded delivery area behind the pins. */
function hull(pts: [number, number][]): [number, number][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return p.length < 3 ? p : [...half(p), ...half([...p].reverse())];
}

/** Delivery band: the copy, a pincode checker, and a real map with a pin for every area we serve. */
export function DeliveryMap({ children }: { children: ReactNode }) {
  const { catalog } = useCart();
  const [sel, setSel] = useState<string | null>(null);
  // A pincode that was checked but isn't served (or isn't a pincode), shown instead of a zone.
  const [miss, setMiss] = useState<string | null>(null);
  const inputId = useId();
  const stage = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  const free = inr(catalog.settings.freeDeliveryOverPaise);

  // Pins drop in the first time the map scrolls into view.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pins = catalog.zones.filter((z) => PIN_COORDS[z.pincode]).map((z) => ({ zone: z, at: view(PIN_COORDS[z.pincode]) }));
  const press = view(PRESS);
  const area = hull([...pins.map((p) => p.at), press]);
  const active = pins.find((p) => p.zone.pincode === sel);
  const zone = catalog.zones.find((z) => z.pincode === sel);

  function check(pin: string) {
    const z = catalog.zones.find((x) => x.pincode === pin);
    setSel(z ? pin : null);
    setMiss(z ? null : pin);
  }
  function pick(pin: string) {
    setMiss(null);
    setSel((s) => (s === pin ? null : pin));
  }

  return (
    <>
      <figure ref={stage} className={`dmap-stage${seen ? " is-in" : ""}`} aria-label="Map of the areas we deliver to">
        <div className="dmap-canvas">
          {tiles.map((t) => (
            // eslint-disable-next-line @next/next/no-img-element -- map tiles are already optimised by the tile server
            <img
              key={t.key}
              className="dmap-tile"
              src={`${TILES}/${Z}/${t.key}.png`}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              style={{ left: pct(t.x, W), top: pct(t.y, H), width: pct(TILE, W), height: pct(TILE, H) }}
            />
          ))}
          <svg className="dmap-area" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <polygon points={area.map((p) => p.join(",")).join(" ")} />
          </svg>

          <span className="dmap-press" style={{ left: pct(press[0], W), top: pct(press[1], H) }} aria-hidden="true">
            <span />
          </span>

          {pins.map(({ zone, at }, i) => (
            <button
              key={zone.pincode}
              type="button"
              className={`dmap-pin${sel === zone.pincode ? " on" : ""}`}
              style={{ left: pct(at[0], W), top: pct(at[1], H), ["--i" as string]: i }}
              aria-label={`${zone.pincode} ${zone.area}`}
              aria-pressed={sel === zone.pincode}
              onClick={() => pick(zone.pincode)}
            >
              <svg viewBox="0 0 24 32" aria-hidden="true">
                <path d="M12 31s10-11.2 10-19A10 10 0 0 0 2 12c0 7.8 10 19 10 19Z" />
                <circle cx="12" cy="12" r="4" />
              </svg>
            </button>
          ))}

          {active && (
            <div
              className={`dmap-tip${active.at[1] < H * 0.28 ? " below" : ""}`}
              style={{ left: pct(Math.min(Math.max(active.at[0], 110), W - 110), W), top: pct(active.at[1], H) }}
              role="status"
            >
              <b>{active.zone.area}</b>
              <span>
                {active.zone.pincode} · {active.zone.days}
              </span>
              <span>{active.zone.feePaise ? `${inr(active.zone.feePaise)} delivery, free over ${free}` : "Free delivery"}</span>
            </div>
          )}
        </div>
        <figcaption className="dmap-credit">
          ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>
        </figcaption>
      </figure>

      <div className="wrap dmap-wrap">
        <div className="dmap-card" data-reveal="stagger">
          {children}
          <form
            className="dmap-check"
            onSubmit={(e) => {
              e.preventDefault();
              check(String(new FormData(e.currentTarget).get("pin") ?? "").trim());
            }}
          >
            <label htmlFor={inputId}>Check your pincode</label>
            <div className="dmap-field">
              <input id={inputId} name="pin" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="postal-code" placeholder="e.g. 500074" required />
              <button className="btn btn-gold" type="submit">
                Check
              </button>
            </div>
          </form>

          <div aria-live="polite">
            {zone ? (
              <div className="dmap-result ok">
                <p className="dmap-result-head">
                  <span className="dmap-badge" aria-hidden="true">
                    ✓
                  </span>
                  <span>
                    We deliver to <b>{zone.area}</b>
                    <small>{zone.pincode}</small>
                  </span>
                </p>
                <ul className="dmap-facts">
                  <li>
                    <Icon name="truck" />
                    {zone.days}
                  </li>
                  <li>
                    <Icon name="cash" />
                    {zone.feePaise ? `${inr(zone.feePaise)} delivery · free over ${free}` : "Free delivery"}
                  </li>
                  <li>
                    <Icon name="shield" />
                    {zone.codOk ? "Cash on delivery or UPI" : "UPI or card"}
                  </li>
                </ul>
              </div>
            ) : miss !== null ? (
              <div className="dmap-result no">
                {/^\d{6}$/.test(miss) ? (
                  <>
                    <p className="dmap-result-head">
                      <span className="dmap-badge" aria-hidden="true">
                        !
                      </span>
                      <span>
                        <b>Not in our area yet</b>
                        <small>{miss} · tell us, we add new areas often</small>
                      </span>
                    </p>
                    <a className="dmap-wa" href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hi, do you deliver to ${miss}?`)}`} target="_blank" rel="noreferrer">
                      <Icon name="wa" />
                      Ask us on WhatsApp
                    </a>
                  </>
                ) : (
                  <p className="dmap-result-head">Enter a 6-digit pincode.</p>
                )}
              </div>
            ) : (
              <p className="dmap-hint">Or tap a pin on the map.</p>
            )}
          </div>

          <ul className="dmap-legend">
            <li>
              <i className="lg-press" aria-hidden="true" />
              Our press, Bairamalguda
            </li>
            <li>
              <i className="lg-pin" aria-hidden="true" />
              {catalog.zones.length} areas we deliver to
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}
