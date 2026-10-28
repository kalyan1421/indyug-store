import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className="wrap page-head" style={{ minHeight: "50vh" }}>
      <p className="eyebrow">Page not found</p>
      <h1>This bottle is empty.</h1>
      <p className="lede">The page you wanted isn&apos;t here. Try the shop, or WhatsApp us and we&apos;ll help.</p>
      <p>
        <Link className="btn btn-primary" href="/shop">
          Go to the shop
        </Link>{" "}
        <Link className="btn btn-ghost" href="/">
          Home
        </Link>
      </p>
    </main>
  );
}
