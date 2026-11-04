import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Image from "next/image";
import { PageBody, PageHead } from "@/components/PageHead";
import { pages } from "@/i18n/pages";
import { langOf } from "@/lib/i18n";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/our-story">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = pages[lang].story;
  return { title: { absolute: t.metaTitle }, description: t.metaDesc, ...pageMeta("/our-story", lang) };
}

export default async function OurStory({ params }: PageProps<"/[lang]/our-story">) {
  const lang = await langOf(params);
  const t = pages[lang].story;
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <PageBody>
        <div className="video-frame">
          <video controls preload="none" poster="/img/founder_frame.jpg">
            <source src="/video/indyug-story.mp4" type="video/mp4" />
          </video>
        </div>
        <p className="note-ai">{t.aiNote}</p>
        <div className="story" style={{ marginTop: 56 }}>
          <div className="portrait">
            <Image src="/img/founder_frame.jpg" alt={t.portraitAlt} width={1400} height={788} sizes="(min-width: 900px) 50vw, 100vw" />
          </div>
          <div className="prose">
            <h2>{t.heading}</h2>
            {t.paragraphs.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
            <p className="quote">{t.quote}</p>
          </div>
        </div>
      </PageBody>
    </>
  );
}
