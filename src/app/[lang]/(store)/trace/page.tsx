import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PageHead } from "@/components/PageHead";
import { pages } from "@/i18n/pages";
import { getCatalog } from "@/lib/catalog";
import { fmtDate } from "@/lib/format";
import { langOf } from "@/lib/i18n";
import { TraceLookup } from "./TraceLookup";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/trace">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = pages[lang].trace;
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/trace", lang) };
}

export default async function Trace({ params }: PageProps<"/[lang]/trace">) {
  const lang = await langOf(params);
  const t = pages[lang].trace;
  const { batches, products } = await getCatalog(lang);
  const rows = [...batches]
    .sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))
    .map((b) => {
      const p = products.find((x) => x.slug === b.slug);
      return { ...b, name: p?.name ?? b.slug, nameTe: p?.nameTe ?? "", tint: p?.tint ?? "#237f79" };
    });
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <div className="wrap" style={{ paddingBottom: 72, display: "grid", gap: 32 }}>
        <TraceLookup rows={rows} />
        <div className="prose" style={{ maxWidth: "none" }}>
          <h2>{t.recent}</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>{t.colBatch}</th>
                  <th>{t.colOil}</th>
                  <th>{t.colPressed}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code} id={r.code}>
                    <td>
                      <b>{r.code}</b>
                    </td>
                    <td>
                      {r.name}
                      {lang === "te" && r.nameTe && (
                        <>
                          {" · "}
                          <span lang="te">{r.nameTe}</span>
                        </>
                      )}
                    </td>
                    <td>{fmtDate(r.pressedOn, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
