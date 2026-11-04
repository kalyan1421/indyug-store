import Link from "next/link";

export const metadata = { title: "Not found" };

export default function AdminNotFound() {
  return (
    <div className="adm-card" style={{ padding: 24 }}>
      <h1>Not found</h1>
      <p>That order, post or page doesn&apos;t exist, or it was deleted.</p>
      <p>
        <Link href="/admin">Back to Today</Link>
      </p>
    </div>
  );
}
