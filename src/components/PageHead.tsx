import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

// Text arrives already in the page language; `lang` is accepted so every page can pass it the same way.

export function PageHead({ eyebrow, title, lede }: { eyebrow: string; title: ReactNode; lede?: ReactNode; lang?: Locale }) {
  return (
    <div className="wrap page-head" data-reveal="stagger">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
    </div>
  );
}

export function PageBody({ children, style }: { children: ReactNode; style?: React.CSSProperties; lang?: Locale }) {
  return (
    <div className="wrap" style={{ paddingBottom: 72, ...style }}>
      {children}
    </div>
  );
}
