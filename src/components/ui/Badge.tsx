import type { ReactNode } from "react";
import styles from "./Badge.module.css";

type Tone = "neutral" | "ok" | "warn" | "crit" | "gold" | "teal";

/** Status pill. Always carries text, so colour is never the only signal. */
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
