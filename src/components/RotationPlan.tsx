import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { home } from "@/i18n/home";
import { ROTATION } from "@/lib/content";
import { localize, type Locale } from "@/lib/i18n";
import type { Product } from "@/lib/types";

/** Satish's four-month rotation as numbered steps, one card per oil (home page and the rotate-the-seed guide). */
export function RotationPlan({ products, lang }: { products: Product[]; lang: Locale }) {
  const t = home[lang].rotate;
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  return (
    <ol className="rotate" data-reveal="stagger">
      {ROTATION.filter((r) => by[r.slug]).map((r, i, all) => {
        const p = by[r.slug];
        return (
          <li key={r.month} className="rot" style={{ "--c": p.tint } as React.CSSProperties}>
            <p className="rot-step" aria-hidden="true">
              <span className="rot-dot">{i + 1}</span>
              {i === all.length - 1 && <span className="rot-loop">{t.again}</span>}
            </p>
            <Link className="rot-card" href={localize(`/oils/${p.slug}`, lang)}>
              <span className="rot-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="rot-bottle">
                <Image src={`/hero/oils/${p.slug.replace(/-oil$/, "")}.webp`} alt="" fill sizes="120px" />
              </span>
              <span className="rot-copy">
                <small>{t.month(i + 1)}</small>
                <b>{p.name}</b>
                <span lang="te" className="te">
                  {p.nameTe}
                </span>
                <span className="rot-use">{p.uses[0]}</span>
                <span className="rot-go">
                  {t.shop({ name: p.name, te: p.nameTe })} <Icon name="arrow" />
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
