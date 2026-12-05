import type { Metadata } from "next";
import Image from "next/image";
import { ArchFrame } from "@/components/ui/ArchFrame";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SectionHead } from "@/components/ui/SectionHead";
import { getCatalog } from "@/lib/catalog";
import { inr } from "@/lib/sizes";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const COLOURS = [
  ["paper", "--paper"],
  ["paper-2", "--paper-2"],
  ["card", "--card"],
  ["line", "--line"],
  ["ink", "--ink"],
  ["muted", "--muted"],
  ["teal", "--teal"],
  ["teal-deep", "--teal-deep"],
  ["teal-soft", "--teal-soft"],
  ["gold", "--gold"],
  ["gold-deep", "--gold-deep"],
  ["gold-soft", "--gold-soft"],
  ["wood", "--wood"],
  ["wood-2", "--wood-2"],
  ["on-wood", "--on-wood"],
] as const;

const SPACING = ["--s1", "--s2", "--s3", "--s4", "--s5", "--s6", "--s7", "--s8"];

export default async function DesignSystem() {
  const { products } = await getCatalog();
  return (
    <div>
      <section className="section">
        <div className="wrap">
          <SectionHead
            eyebrow="INDYUG · design system"
            title="Tokens and components"
            lede="Source of truth: src/styles/tokens.css and src/components/ui. Not indexed by search engines."
          />

          <h3 className={styles.sub}>Colour</h3>
          <div className={styles.swatches}>
            {COLOURS.map(([name, v]) => (
              <div key={v} className={styles.swatch}>
                <span style={{ background: `var(${v})` }} />
                <code>{name}</code>
              </div>
            ))}
          </div>

          <h3 className={styles.sub}>Oil label tints (from the catalogue)</h3>
          <div className={styles.oils}>
            {products.map((o) => (
              <figure key={o.slug}>
                <ArchFrame tint={o.tint} tag={o.variants[0]?.imageIsConcept ? "Design concept" : undefined}>
                  <Image src={`/products/${o.slug}-sm.webp`} alt="" width={240} height={300} />
                </ArchFrame>
                <figcaption>
                  {o.name} <span lang="te">{o.nameTe}</span>
                  <span>{o.variants[0] ? `from ${inr(o.variants[0].pricePaise)}` : "Coming soon"}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section on-wood">
        <div className="wrap stack">
          <h3 className={styles.sub}>Type</h3>
          <p className="eyebrow">Eyebrow · Alegreya Sans caps</p>
          <h1>Alegreya Sans 800, <em>italic</em></h1>
          <h2>Heading two, display 700</h2>
          <h3>Heading three for cards</h3>
          <p className="lede">Lede in Alegreya Sans. Pressed slowly in a wooden ganuga, bottled the same week.</p>
          <p>
            Body copy in Alegreya Sans 17/1.6. <span lang="te">తెలుగు: చల్లగా గానుగలో ఆడించిన నూనె</span>
          </p>
          <div className={styles.row}>
            <Button variant="gold">Gold on wood</Button>
            <Button variant="ghost">Ghost on wood</Button>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap stack">
          <h3 className={styles.sub}>Buttons</h3>
          <div className={styles.row}>
            <Button>Primary</Button>
            <Button variant="gold">Gold</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="wa">WhatsApp</Button>
            <Button disabled>Disabled</Button>
          </div>

          <h3 className={styles.sub}>Badges</h3>
          <div className={styles.row}>
            <Badge>New</Badge>
            <Badge tone="ok">Paid</Badge>
            <Badge tone="warn">COD pending</Badge>
            <Badge tone="crit">Sold out</Badge>
            <Badge tone="gold">Best value</Badge>
            <Badge tone="teal">Pressed 26 Oct</Badge>
          </div>

          <h3 className={styles.sub}>Spacing</h3>
          <div className={styles.spacing}>
            {SPACING.map((v) => (
              <div key={v}>
                <span style={{ width: `var(${v})` }} />
                <code>{v}</code>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
