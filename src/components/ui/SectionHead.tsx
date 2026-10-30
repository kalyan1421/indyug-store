import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import styles from "./SectionHead.module.css";

export function SectionHead({
  eyebrow,
  title,
  lede,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  action?: ReactNode;
  lang?: Locale; // text arrives already translated
}) {
  return (
    <div className={styles.head}>
      <div className={styles.copy} data-reveal="stagger">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {lede && <p className="lede">{lede}</p>}
      </div>
      {action}
    </div>
  );
}
