import type { CSSProperties, ReactNode } from "react";
import styles from "./ArchFrame.module.css";

/** The arched label frame every product sits in, tinted with that oil's label colour. */
export function ArchFrame({
  tint,
  ratio = "4 / 5",
  tag,
  children,
}: {
  tint: string;
  ratio?: string;
  tag?: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.frame} style={{ "--c": tint, aspectRatio: ratio } as CSSProperties}>
      {children}
      {tag && <span className={styles.tag}>{tag}</span>}
    </div>
  );
}
