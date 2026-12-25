import { requireTeam } from "@/lib/admin";
import { AdminPassword } from "./AdminPassword";

export const metadata = { title: "New password" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

/** Where the admin's "Forgot password?" email lands. The link has already signed the person in (auth/callback). */
export default async function AdminPasswordPage() {
  const { user, name } = await requireTeam(["owner", "staff", "delivery"]);
  return <AdminPassword who={user.email ?? name} />;
}
