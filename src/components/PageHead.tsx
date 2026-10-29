import type { ReactNode } from "react";

export function PageHead({ eyebrow, title, lede }: { eyebrow: string; title: ReactNode; lede?: ReactNode }) {
  return (
    <div className="wrap page-head" data-reveal="stagger">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
    </div>
  );
}

export function PageBody({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div className="wrap" style={{ paddingBottom: 72, ...style }}>
      {children}
    </div>
  );
}
