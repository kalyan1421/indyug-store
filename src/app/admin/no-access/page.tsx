import Link from "next/link";

export const metadata = { title: "No access" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

export default function NoAccess() {
  return (
    <section className="adm-card" style={{ maxWidth: 560 }}>
      <h1>This account isn&apos;t on the team yet.</h1>
      <p>Ask the owner to add your mobile number or email under Team &amp; settings, then sign in again.</p>
      <p className="adm-row">
        <Link className="btn btn-primary adm-btn" href="/">
          Go to the shop
        </Link>
        <Link className="btn btn-ghost adm-btn" href="/admin/login">
          Sign in with a team email
        </Link>
      </p>
    </section>
  );
}
