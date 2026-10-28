import type { Metadata } from "next";
import Image from "next/image";
import { PageBody, PageHead } from "@/components/PageHead";

export const metadata: Metadata = {
  title: { absolute: "Our Story: From JK Tyre to the Ganuga | INDYUG" },
  description: "How Yelgoe Satish Kumar left JK Tyre to start INDYUG, incubated at ABI, ICAR-IIOR Hyderabad.",
  alternates: { canonical: "/our-story" },
};

export default function OurStory() {
  return (
    <>
      <PageHead eyebrow="Our story" title="A sales manager who went back to the seed." lede="Watch the four-minute film about Satish, the ganuga and why INDYUG exists." />
      <PageBody>
        <div className="video-frame">
          <video controls preload="none" poster="/img/founder_frame.jpg">
            <source src="/video/indyug-story.mp4" type="video/mp4" />
          </video>
        </div>
        <p className="note-ai">The film uses some AI-generated voice and imagery, labelled as such where it appears.</p>
        <div className="story" style={{ marginTop: 56 }}>
          <div className="portrait">
            <Image src="/img/founder_frame.jpg" alt="Yelgoe Satish Kumar in his office" width={1400} height={788} sizes="(min-width: 900px) 50vw, 100vw" />
          </div>
          <div className="prose">
            <h2>From tyres to the ganuga</h2>
            <p>
              Yelgoe Satish Kumar spent his career in sales, rising to All India Manager at JK Tyre. Travelling across the country, he kept
              noticing the same thing: the oil in most kitchens had been refined until it had no smell, no colour and no story.
            </p>
            <p>
              In 2021 he started INDYUG in Malakpet, Hyderabad, to press oil the slow way his family remembered. He joined the Agri-Business
              Incubation unit of ICAR-Indian Institute of Oilseeds Research, which guided the choice of seeds and the pressing process.
            </p>
            <p>
              Today INDYUG presses ten oils at its unit in Bairamalguda, L.B. Nagar, in packs from 50 ml to 15 litres, for families, restaurants
              and shops across Hyderabad.
            </p>
            <p className="quote">Rotate the seed, not the brand.</p>
          </div>
        </div>
      </PageBody>
    </>
  );
}
