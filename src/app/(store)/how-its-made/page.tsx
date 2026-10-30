import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { LoopVideo } from "@/components/LoopVideo";
import { getCatalog } from "@/lib/catalog";
import { fmtDate } from "@/lib/format";
import { PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";

export const metadata: Metadata = {
  title: { absolute: "How Cold Pressed Oil Is Made | INDYUG" },
  description: "From seed to bottle at INDYUG's unit in L.B. Nagar: slow pressing below 45 °C, cloth filtering, no refining.",
  alternates: { canonical: "/how-its-made" },
};

// The page walks the four steps as alternating chapters, each with something to look at that backs the
// claim: the seeds, a temperature scale, what is and isn't done to the oil, and the latest dated batch.

const COMPARE = [
  ["How oil leaves the seed", "Pressed slowly", "Pressed, then dissolved out with a solvent such as hexane"],
  ["Heat", "Below about 45 °C", "Over 200 °C during deodorising"],
  ["Bleaching and deodorising", "None", "Yes, to remove colour and smell"],
  ["Smell and colour", "Of the seed", "Neutral"],
  ["Yield per kilo of seed", "Lower", "Higher"],
];

const EXPECT = [
  ["It smells of the seed", "That's how you know it wasn't refined."],
  ["A little sediment is normal", "It settles from the press."],
  ["Colour changes slightly", "From batch to batch, because nothing evens it out."],
  ["Leaking or damaged?", "Send a photo on WhatsApp and we'll replace it."],
];

export default async function HowItsMade() {
  const { products, batches } = await getCatalog();
  const latest = [...batches].sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0];
  const latestOil = latest && products.find((p) => p.slug === latest.slug);
  const sizes = (Object.keys(PACK_SIZES) as PackSize[]).filter((s) => products.some((p) => p.variants.some((v) => v.size === s)));
  const seeds = products.map((p) => ({ slug: p.slug, name: p.name.replace(/ Oil$/, ""), tint: p.tint }));

  return (
    <>
      <section className="hm-hero on-wood" aria-labelledby="hm-title">
        <div className="wrap hm-hero-grid">
          <div className="hm-hero-copy" data-reveal="stagger">
            <p className="eyebrow">How it&apos;s made</p>
            <h1 id="hm-title">Seed, press, cloth, bottle.</h1>
            <p className="lede">
              Four steps and nothing else. A wooden press turns the seed slowly at our unit in L.B. Nagar, so the oil keeps the taste and smell of the
              seed.
            </p>
            <ol className="hm-index">
              {["Seed", "Press", "Settle", "Pack"].map((s, i) => (
                <li key={s}>
                  <a href={`#step-${i + 1}`}>
                    <span>0{i + 1}</span>
                    {s}
                  </a>
                </li>
              ))}
            </ol>
          </div>
          <div className="hm-hero-media g-media">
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
              <LoopVideo src="/video/hero-press.mp4" poster="/video/hero-press.jpg" label="A wooden ganuga pressing oil" />
              {latest && (
                <div className="g-batch">
                  <small>Latest batch · {latest.code}</small>
                  <b>Pressed on {fmtDate(latest.pressedOn)}</b>
                </div>
              )}
            </div>
          </div>
        </div>
        <ul className="wrap hm-proof">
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
      </section>

      <div className="hm-chapters">
        <section className="wrap hm-step" id="step-1" aria-labelledby="step-1-title">
          <div className="hm-step-copy" data-reveal="stagger">
            <p className="hm-kicker">
              <span>01</span> Seed
            </p>
            <h2 id="step-1-title">Choose and clean</h2>
            <p className="lede">Seed is bought in season, dried and cleaned to remove stones, husk and broken kernels.</p>
            <p>These are the seeds we press today. Each has its own oil, its own taste and its own use in the kitchen.</p>
          </div>
          <div className="hm-panel hm-seeds" data-reveal="stagger">
            {seeds.map((s) => (
              <Link key={s.slug} href={`/oils/${s.slug}`} className="hm-seed" style={{ "--c": s.tint } as React.CSSProperties}>
                <Image src={`/seeds/${s.slug.replace(/-oil$/, "")}.webp`} alt="" width={800} height={800} sizes="72px" />
                <span>{s.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="wrap hm-step flip" id="step-2" aria-labelledby="step-2-title">
          <div className="hm-step-copy" data-reveal="stagger">
            <p className="hm-kicker">
              <span>02</span> Press
            </p>
            <h2 id="step-2-title">Slow pressing</h2>
            <p className="lede">The press turns slowly. Friction warms the seed a little, but it stays below about 45 °C.</p>
            <p>No outside heat and no solvent. The oil that comes out is the oil that was in the seed, which is why the yield per kilo is lower.</p>
          </div>
          <div className="hm-panel hm-heat on-wood" data-reveal="up">
            <p className="hm-panel-title">How hot the oil gets</p>
            <div className="hm-gauge">
              <div className="hm-gauge-row">
                <span>INDYUG cold pressed</span>
                <b>below 45 °C</b>
              </div>
              <div className="hm-bar">
                <i style={{ width: "20%" }} />
              </div>
            </div>
            <div className="hm-gauge">
              <div className="hm-gauge-row">
                <span>Typical refined oil</span>
                <b className="hot">over 200 °C</b>
              </div>
              <div className="hm-bar">
                <i className="hot" style={{ width: "92%" }} />
              </div>
            </div>
            <div className="hm-scale" aria-hidden="true">
              <span>0 °C</span>
              <span>100 °C</span>
              <span>200 °C+</span>
            </div>
          </div>
        </section>

        <section className="wrap hm-step" id="step-3" aria-labelledby="step-3-title">
          <div className="hm-step-copy" data-reveal="stagger">
            <p className="hm-kicker">
              <span>03</span> Settle
            </p>
            <h2 id="step-3-title">Rest and cloth filter</h2>
            <p className="lede">Fine particles settle out; the oil is filtered through cloth. Nothing is bleached or deodorised.</p>
            <p>That&apos;s why it keeps its colour and smell, and why a little sediment at the bottom of the bottle is normal.</p>
          </div>
          <ul className="hm-panel hm-checks" data-reveal="stagger">
            <li className="yes">
              <span aria-hidden="true">✓</span>
              <b>Rested</b>
              <small>so fine particles settle out</small>
            </li>
            <li className="yes">
              <span aria-hidden="true">✓</span>
              <b>Filtered through cloth</b>
              <small>nothing added to the oil</small>
            </li>
            <li className="no">
              <span aria-hidden="true">✕</span>
              <b>Bleached</b>
              <small>never: the colour is the seed&apos;s own</small>
            </li>
            <li className="no">
              <span aria-hidden="true">✕</span>
              <b>Deodorised</b>
              <small>never: the smell is the seed&apos;s own</small>
            </li>
          </ul>
        </section>

        <section className="wrap hm-step flip" id="step-4" aria-labelledby="step-4-title">
          <div className="hm-step-copy" data-reveal="stagger">
            <p className="hm-kicker">
              <span>04</span> Pack
            </p>
            <h2 id="step-4-title">Bottle and date</h2>
            <p className="lede">Bottled with the pressing date, and delivered by our own team.</p>
            <ul className="hm-sizes" aria-label="Pack sizes">
              {sizes.map((s) => (
                <li key={s}>{PACK_SIZES[s].label}</li>
              ))}
            </ul>
            <Link className="link-arrow" href="/trace">
              Trace your bottle
            </Link>
          </div>
          <div className="hm-panel hm-pack" data-reveal="up">
            <Image
              src="/img/lineup_5_bottles_1L.jpg"
              alt="Five 1 litre bottles of INDYUG cold pressed oil in a row"
              width={1400}
              height={1054}
              sizes="(min-width: 960px) 560px, 100vw"
            />
            {latest && (
              <div className="hm-label">
                <small>Batch {latest.code}</small>
                <b>{latestOil?.name ?? "Pressed"}</b>
                <span>Pressed on {fmtDate(latest.pressedOn)}</span>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="section hm-compare-sec" aria-labelledby="compare-title">
        <div className="wrap">
          <div className="hm-sec-head" data-reveal="stagger">
            <p className="eyebrow">Side by side</p>
            <h2 id="compare-title">Cold pressed and refined</h2>
          </div>
          <div className="tablewrap hm-compare" data-reveal="up">
            <table>
              <thead>
                <tr>
                  <th>
                    <span className="sr-only">Compared on</span>
                  </th>
                  <th className="us">INDYUG cold pressed</th>
                  <th>Typical refined oil</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([a, b, c]) => (
                  <tr key={a}>
                    <th scope="row">{a}</th>
                    <td className="us" data-label="INDYUG">
                      {b}
                    </td>
                    <td data-label="Refined">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="expect-title">
        <div className="wrap hm-watch">
          <figure className="hm-reel" data-reveal="up">
            <div className="video-frame">
              <video controls preload="none" poster="/video/hero-press.jpg">
                <source src="/video/cold-pressed-explainer.mp4" type="video/mp4" />
              </video>
            </div>
            <figcaption className="note-ai">Explainer reel; parts use AI-generated footage.</figcaption>
          </figure>
          <div className="hm-expect" data-reveal="stagger">
            <p className="eyebrow">Your first bottle</p>
            <h2 id="expect-title">What to expect</h2>
            <dl>
              {EXPECT.map(([t, d]) => (
                <div key={t}>
                  <dt>{t}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="band-teal hm-cta">
        <div className="wrap hm-cta-inner" data-reveal="stagger">
          <h2>Taste the seed, not the factory.</h2>
          <div className="hero-ctas cta-pair" style={{ margin: 0 }}>
            <Link className="btn btn-gold" href="/shop">
              Shop all {products.length} oils
            </Link>
            <Link className="btn btn-ghost hm-ghost" href="/trace">
              Trace a batch
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
