"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/brand";
import { freeDeliveryRule, inr } from "@/lib/sizes";
import { useCart } from "./CartProvider";
import { useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";

// Approximate centre of the pincodes shown as pins, spread across Hyderabad. Every other served pincode
// works in the checker and at checkout too, counted in the legend instead.
const PIN_COORDS: Record<string, [number, number]> = {
  "500074": [17.3457, 78.5522], // L.B. Nagar
  "500060": [17.3688, 78.5247], // Dilsukhnagar
  "500068": [17.3625, 78.5665], // Nagole
  "500070": [17.3285, 78.5605], // Vanasthalipuram
  "501505": [17.327, 78.605], // Hayathnagar
  "500058": [17.2985, 78.5285], // Badangpet
  "500039": [17.4005, 78.559], // Uppal
  "500002": [17.3616, 78.4747], // Charminar
  "500001": [17.3893, 78.4752], // Abids
  "500003": [17.4399, 78.4983], // Secunderabad
  "500034": [17.4156, 78.4347], // Banjara Hills
  "500033": [17.4325, 78.4073], // Jubilee Hills
  "500081": [17.4486, 78.3908], // Madhapur
  "500032": [17.4401, 78.3489], // Gachibowli
  "500072": [17.4849, 78.4138], // Kukatpally
  "500049": [17.4968, 78.3526], // Miyapur
  "500028": [17.3926, 78.4398], // Mehdipatnam
  "500030": [17.3205, 78.4002], // Rajendranagar
  "501218": [17.2603, 78.3969], // Shamshabad
  "500062": [17.4777, 78.5653], // ECIL
  "500010": [17.5025, 78.5047], // Alwal
  "500014": [17.5367, 78.4867], // Kompally
  "500088": [17.4502, 78.6864], // Ghatkesar
};
const PRESS: [number, number] = [17.3395, 78.5415]; // Bairamalguda

// Free delivery on 5 L+ anywhere in Hyderabad: drawn as the Outer Ring Road, roughly, clockwise from the north.
const CITY: [number, number][] = [
  [17.588, 78.49], // Kandlakoya
  [17.57, 78.575], // Shamirpet
  [17.52, 78.64], // Keesara
  [17.445, 78.7], // Ghatkesar
  [17.37, 78.655], // Taramatipet
  [17.3, 78.625], // Pedda Amberpet
  [17.235, 78.535], // Bongulur
  [17.205, 78.46], // Tukkuguda
  [17.225, 78.38], // Shamshabad
  [17.33, 78.345], // Himayat Sagar
  [17.4, 78.32], // Kokapet
  [17.48, 78.29], // Kollur
  [17.53, 78.27], // Patancheru
  [17.575, 78.375], // Dundigal
];

// Static slippy-map canvas: world pixels at zoom Z, W×H, with the city's centre at AX across
// (extra map to the west sits behind the copy card). CSS scales it to cover the section; keep W/H at the
// 2050/820 aspect and AX in sync with the canvas translate in store.css.
const Z = 11;
const W = 1700;
const H = 680;
const AX = 0.62;
const CENTER: [number, number] = [17.4, 78.485];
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

/** Delivery band: the copy, a pincode checker, and a real map with a pin for every area we serve. */
export function DeliveryMap({ children }: { children: ReactNode }) {
  const { catalog } = useCart();
  const lang = useLang();
  const t = common[lang];
  const [sel, setSel] = useState<string | null>(null);
  // A pincode that was checked but isn't served (or isn't a pincode), shown instead of a zone.
  const [miss, setMiss] = useState<string | null>(null);
  const inputId = useId();
  const stage = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  const free = freeDeliveryRule(catalog.settings, lang);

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
  const area = CITY.map(view);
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
      <figure ref={stage} className={`dmap-stage${seen ? " is-in" : ""}`} aria-label={t.mapLabel}>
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
              <span>{active.zone.feePaise ? t.feeLine(inr(active.zone.feePaise), free) : t.freeDelivery}</span>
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
            <label htmlFor={inputId}>{t.checkPin}</label>
            <div className="dmap-field">
              <input id={inputId} name="pin" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="postal-code" placeholder={t.pinExample} required />
              <button className="btn btn-gold" type="submit">
                {t.check}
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
                    {t.weDeliverTo} <b>{zone.area}</b>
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
                    {zone.feePaise ? t.feeShort(inr(zone.feePaise), free) : t.freeDelivery}
                  </li>
                  <li>
                    <Icon name="shield" />
                    {zone.codOk ? t.codOrUpi : t.upiOrCard}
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
                        <b>{t.notYet}</b>
                        <small>{t.tellUs(miss)}</small>
                      </span>
                    </p>
                    <a className="dmap-wa" href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(t.askPinWa(miss))}`} target="_blank" rel="noreferrer">
                      <Icon name="wa" />
                      {t.askUsWa}
                    </a>
                  </>
                ) : (
                  <p className="dmap-result-head">{t.pinBad}</p>
                )}
              </div>
            ) : (
              <p className="dmap-hint">{t.tapPin}</p>
            )}
          </div>

          <ul className="dmap-legend">
            <li>
              <i className="lg-press" aria-hidden="true" />
              {t.ourPress}
            </li>
            <li>
              <i className="lg-zone" aria-hidden="true" />
              {t.freeZone(free)}
            </li>
            <li>
              <i className="lg-pin" aria-hidden="true" />
              {t.areasCount(pins.length)}
            </li>
            {catalog.zones.length > pins.length && <li>{t.moreAreas(catalog.zones.length - pins.length)}</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
