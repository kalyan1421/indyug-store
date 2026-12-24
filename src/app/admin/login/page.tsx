import { redirect } from "next/navigation";
import { getStaff } from "@/lib/admin";
import { AdminLogin } from "./AdminLogin";

export const metadata = { title: "Sign in" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

/** Team sign-in with email and password. Already signed in as team → straight to the admin. */
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const to = typeof next === "string" && next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin";
  const s = await getStaff();
  if (s?.role) redirect(s.role === "delivery" ? "/admin/deliveries" : to);
  return <AdminLogin next={to} signedInAs={s ? (s.user.email ?? s.name) : null} badLink={error === "link"} />;
}
