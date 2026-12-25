import type { Metadata } from "next";
import { isOil } from "@/lib/categories";
import { pageMeta } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { LoopVideo } from "@/components/LoopVideo";
import { how } from "@/i18n/how";
import { freshPressingCutoff, getCatalog } from "@/lib/catalog";
import { fmtDate, isRecentPressing } from "@/lib/format";
import { langOf, localize } from "@/lib/i18n";
import { PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/how-its-made">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = how[lang];
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/how-its-made", lang) };
}

// The page walks the four steps as alternating chapters, each with something to look at that backs the
// claim: the seeds, a temperature scale, what is and isn't done to the oil, and the latest dated batch.

export default async function HowItsMade({ params }: PageProps<"/[lang]/how-its-made">) {
  const lang = await langOf(params);
  const t = how[lang];
  const { products, batches } = await getCatalog(lang);
  const lastBatch = [...batches].sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0];
  const latest = lastBatch && isRecentPressing(lastBatch.pressedOn, await freshPressingCutoff()) ? lastBatch : undefined; // hide a stale pressing date
  const latestOil = latest && products.find((p) => p.slug === latest.slug);
  const oils = products.filter((p) => p.use !== "other"); // this page is about pressing oil
  const sizes = (Object.keys(PACK_SIZES) as PackSize[]).filter((s) => oils.some((p) => p.variants.some((v) => v.size === s)));
  // seed names: English name (and its Telugu name under it on the Telugu page)
  const seeds = oils.map((p) => ({ slug: p.slug, name: p.name.replace(/ Oil$/, ""), te: p.nameTe.replace(/\s*నూనె$/, ""), tint: p.tint, onSale: p.variants.length > 0 }));
  const pressed = latest ? fmtDate(latest.pressedOn, lang) : "";

  return (
    <>
      <section className="hm-hero on-wood" aria-labelledby="hm-title">
        <div className="wrap hm-hero-grid">
          <div className="hm-hero-copy" data-reveal="stagger">
            <p className="eyebrow">{t.eyebrow}</p>
            <h1 id="hm-title">{t.title}</h1>
            <p className="lede">{t.lede}</p>
            <ol className="hm-index">
              {t.index.map((s, i) => (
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
                <b>{t.tempTitle}</b>
                <span>{t.tempSub}</span>
              </p>
            </div>
            <div className="arch">
              <LoopVideo src="/video/hero-press.mp4" poster="/video/hero-press.jpg" label={t.videoLabel} />
              {latest && (
                <div className="g-batch">
                  <small>{t.latestBatch(latest.code)}</small>
                  <b>{t.pressedOn(pressed)}</b>
                </div>
              )}
            </div>
          </div>
        </div>
        <ul className="wrap hm-proof">
          {t.proof.map(([b, s]) => (
            <li key={b}>
              <b>{b}</b>
              <span>{s}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="hm-chapters">
        <section className="wrap hm-step" id="step-1" aria-labelledby="step-1-title">
          <div className="hm-step-copy" data-reveal="stagger">
            <p className="hm-kicker">
              <span>01</span> {t.index[0]}
            </p>
            <h2 id="step-1-title">{t.s1.title}</h2>
            <p className="lede">{t.s1.lede}</p>
            <p>{t.s1.body}</p>
          </div>
          <div className="hm-panel hm-seeds" data-reveal="stagger">
            {seeds.map((s) => {
              const body = (<>
                <Image src={`/seeds/${s.slug.replace(/-oil$/, "")}.webp`} alt="" width={800} height={800} sizes="72px" />
                <span>{s.name}</span>
                {lang === "te" && <small lang="te">{s.te}</small>}
              </>);
              const style = { "--c": s.tint } as React.CSSProperties;
              return s.onSale ? (
                <Link key={s.slug} href={localize(`/oils/${s.slug}`, lang)} className="hm-seed" style={style}>{body}</Link>
              ) : (
                <div key={s.slug} className="hm-seed" style={style}>{body}</div> // no page until it has a pack
              );
            }
            )}
          </div>
        </section>

        <section className="wrap hm-step flip" id="step-2" aria-labelledby="step-2-title">
          <div className="hm-step-copy" data-reveal="stagger">
            <p className="hm-kicker">
              <span>02</span> {t.index[1]}
            </p>
            <h2 id="step-2-title">{t.s2.title}</h2>
            <p className="lede">{t.s2.lede}</p>
            <p>{t.s2.body}</p>
          </div>
          <div className="hm-panel hm-heat on-wood" data-reveal="up">
            <p className="hm-panel-title">{t.s2.panel}</p>
            <div className="hm-gauge">
              <div className="hm-gauge-row">
                <span>{t.s2.us}</span>
                <b>{t.s2.usTemp}</b>
              </div>
              <div className="hm-bar">
                <i style={{ width: "20%" }} />
              </div>
            </div>
            <div className="hm-gauge">
              <div className="hm-gauge-row">
                <span>{t.s2.them}</span>
                <b className="hot">{t.s2.themTemp}</b>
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
              <span>03</span> {t.index[2]}
            </p>
            <h2 id="step-3-title">{t.s3.title}</h2>
            <p className="lede">{t.s3.lede}</p>
            <p>{t.s3.body}</p>
          </div>
          <ul className="hm-panel hm-checks" data-reveal="stagger">
            {t.s3.checks.map(([b, s], i) => (
              <li key={b} className={i < 2 ? "yes" : "no"}>
                <span aria-hidden="true">{i < 2 ? "✓" : "✕"}</span>
                <b>{b}</b>
                <small>{s}</small>
              </li>
            ))}
          </ul>
        </section>

        <section className="wrap hm-step flip" id="step-4" aria-labelledby="step-4-title">
          <div className="hm-step-copy" data-reveal="stagger">
            <p className="hm-kicker">
              <span>04</span> {t.index[3]}
            </p>
            <h2 id="step-4-title">{t.s4.title}</h2>
            <p className="lede">{t.s4.lede}</p>
            <ul className="hm-sizes" aria-label={t.s4.sizes}>
              {sizes.map((s) => (
                <li key={s}>{PACK_SIZES[s].label}</li>
              ))}
            </ul>
            <Link className="link-arrow" href={localize("/trace", lang)}>
              {t.s4.trace}
            </Link>
          </div>
          <div className="hm-panel hm-pack" data-reveal="up">
            <Image src="/img/lineup_5_bottles_1L.jpg" alt={t.s4.imageAlt} width={1400} height={1054} sizes="(min-width: 960px) 560px, 100vw" />
            {latest && (
              <div className="hm-label">
                <small>{t.s4.batch(latest.code)}</small>
                <b>{latestOil ? (lang === "te" ? latestOil.nameTe : latestOil.name) : t.s4.pressed}</b>
                <span>{t.pressedOn(pressed)}</span>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="section hm-compare-sec" aria-labelledby="compare-title">
        <div className="wrap">
          <div className="hm-sec-head" data-reveal="stagger">
            <p className="eyebrow">{t.compare.eyebrow}</p>
            <h2 id="compare-title">{t.compare.title}</h2>
          </div>
          <div className="tablewrap hm-compare" data-reveal="up">
            <table>
              <thead>
                <tr>
                  <th>
                    <span className="sr-only">{t.compare.comparedOn}</span>
                  </th>
                  <th className="us">{t.compare.us}</th>
                  <th>{t.compare.them}</th>
                </tr>
              </thead>
              <tbody>
                {t.compare.rows.map(([a, b, c]) => (
                  <tr key={a}>
                    <th scope="row">{a}</th>
                    <td className="us" data-label={t.compare.usShort}>
                      {b}
                    </td>
                    <td data-label={t.compare.themShort}>{c}</td>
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
            <figcaption className="note-ai">{t.reelNote}</figcaption>
          </figure>
          <div className="hm-expect" data-reveal="stagger">
            <p className="eyebrow">{t.expect.eyebrow}</p>
            <h2 id="expect-title">{t.expect.title}</h2>
            <dl>
              {t.expect.rows.map(([a, d]) => (
                <div key={a}>
                  <dt>{a}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="band-teal hm-cta">
        <div className="wrap hm-cta-inner" data-reveal="stagger">
          <h2>{t.cta.title}</h2>
          <div className="hero-ctas cta-pair" style={{ margin: 0 }}>
            <Link className="btn btn-gold" href={localize("/shop", lang)}>
              {t.cta.shop(products.filter(isOil).length)}
            </Link>
            <Link className="btn btn-ghost hm-ghost" href={localize("/trace", lang)}>
              {t.cta.trace}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
