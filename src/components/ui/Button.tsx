import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Button.module.css";

type Variant = "primary" | "gold" | "ghost" | "whatsapp";

type Common = { variant?: Variant; block?: boolean; children: ReactNode };
type AsLink = Common & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className">;
type AsButton = Common & { href?: undefined } & Omit<ComponentProps<"button">, "className">;

export function Button(props: AsLink | AsButton) {
  const { variant = "primary", block, children, ...rest } = props;
  const className = [styles.btn, styles[variant], block && styles.block].filter(Boolean).join(" ");

  if (rest.href !== undefined) {
    return (
      <Link className={className} {...(rest as AsLink)}>
        {children}
      </Link>
    );
  }
  return (
    <button className={className} {...(rest as Omit<AsButton, keyof Common>)}>
      {children}
    </button>
  );
}
