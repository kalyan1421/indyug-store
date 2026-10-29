import type { Metadata } from "next";
import { PageBody, PageHead } from "@/components/PageHead";

export const metadata: Metadata = {
  title: { absolute: "How Cold Pressed Oil Is Made | INDYUG" },
  description: "From seed to bottle at INDYUG's unit in L.B. Nagar: slow pressing below 45 °C, cloth filtering, no refining.",
  alternates: { canonical: "/how-its-made" },
};

const STEPS = [
  ["01 · Seed", "Choose and clean", "Seed is bought in season, dried and cleaned to remove stones, husk and broken kernels."],
  ["02 · Press", "Slow pressing", "The press turns slowly. Friction warms the seed a little, but it stays below about 45 °C."],
  ["03 · Settle", "Rest and cloth filter", "Fine particles settle out; the oil is filtered through cloth. Nothing is bleached or deodorised."],
  ["04 · Pack", "Bottle and date", "Bottled in 50 ml to 15 L with the pressing date, and delivered by our own team."],
];

const COMPARE = [
  ["How oil leaves the seed", "Pressed slowly", "Pressed, then dissolved out with a solvent such as hexane"],
  ["Heat", "Below about 45 °C", "Over 200 °C during deodorising"],
  ["Bleaching and deodorising", "None", "Yes, to remove colour and smell"],
  ["Smell and colour", "Of the seed", "Neutral"],
  ["Yield per kilo of seed", "Lower", "Higher"],
];

export default function HowItsMade() {
  return (
    <>
      <PageHead eyebrow="How it's made" title="Seed, press, cloth, bottle." lede="Four steps and nothing else. Here is what happens at our unit in L.B. Nagar." />
      <PageBody>
        <h2 className="sr-only">The four steps</h2>
        <div className="steps" style={{ color: "var(--ink)" }} data-reveal="stagger">
          {STEPS.map(([n, h, p]) => (
            <div className="step" key={n} style={{ borderColor: "var(--line)" }}>
              <span className="step-num" style={{ color: "var(--teal-ink)" }}>
                {n}
              </span>
              <h3>{h}</h3>
              <p className="muted">{p}</p>
            </div>
          ))}
        </div>
        <div className="video-frame" style={{ marginTop: 48, aspectRatio: "9/16", maxWidth: 380 }}>
          <video controls preload="none" poster="/video/hero-press.jpg">
            <source src="/video/cold-pressed-explainer.mp4" type="video/mp4" />
          </video>
        </div>
        <p className="note-ai">Explainer reel; parts use AI-generated footage.</p>
        <div className="prose" style={{ marginTop: 48 }}>
          <h2>Cold pressed and refined, side by side</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>
                    <span className="sr-only">Compared on</span>
                  </th>
                  <th>INDYUG cold pressed</th>
                  <th>Typical refined oil</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([a, b, c]) => (
                  <tr key={a}>
                    <td>{a}</td>
                    <td>{b}</td>
                    <td>{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageBody>
    </>
  );
}
