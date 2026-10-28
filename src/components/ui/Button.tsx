import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// Styles: .btn and variants in src/styles/store.css
type Variant = "primary" | "gold" | "ghost" | "wa";

type Common = { variant?: Variant; block?: boolean; className?: string; children: ReactNode };
type AsLink = Common & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className">;
type AsButton = Common & { href?: undefined } & Omit<ComponentProps<"button">, "className">;

export function Button(props: AsLink | AsButton) {
  const { variant = "primary", block, className: extra, children, ...rest } = props;
  const className = ["btn", `btn-${variant}`, block && "btn-block", extra].filter(Boolean).join(" ");

  if (rest.href !== undefined) {
    const external = /^https?:/.test(rest.href);
    if (external) {
      const { href, ...a } = rest as AsLink;
      return (
        <a className={className} href={href} rel="noopener" {...(a as ComponentProps<"a">)}>
          {children}
        </a>
      );
    }
    return (
      <Link className={className} {...(rest as AsLink)}>
        {children}
      </Link>
    );
  }
  return (
    <button className={className} type="button" {...(rest as Omit<AsButton, keyof Common>)}>
      {children}
    </button>
  );
}
