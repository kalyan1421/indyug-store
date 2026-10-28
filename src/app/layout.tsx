import type { Metadata, Viewport } from "next";
import { SITE } from "@/lib/brand";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | L.B. Nagar, Hyderabad`, template: `%s | INDYUG` },
  description:
    "Cold pressed groundnut, sesame, safflower, mustard and coconut oils, pressed in L.B. Nagar, Hyderabad. Home delivery with cash on delivery or UPI.",
  icons: { icon: "/brand/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#f4f5f0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={fontVariables}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div id="main">{children}</div>
      </body>
    </html>
  );
}
