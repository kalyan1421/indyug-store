import { after, NextResponse, type NextRequest } from "next/server";
import { sendWelcomeEmail } from "@/lib/email.server";
import { safeNext } from "@/lib/format";
import { authClient } from "@/lib/supabase/auth";

// Google sign-in, email confirmation and password-reset links return here with ?code=… (PKCE). Exchange it for a session cookie, then go on.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const db = await authClient();
  if (code && db) {
    const { data, error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      await db.rpc("claim_guest_orders"); // guest orders placed with this (confirmed) email, or an older verified mobile
      const user = data.user;
      const lang = next === "/te" || next.startsWith("/te/") || request.cookies.get("lang")?.value === "te" ? "te" : "en";
      if (user) after(() => sendWelcomeEmail(user.id, user.email, lang)); // first sign-in only
      // Ticked "send me offers" when creating an email account: apply it once the email is confirmed, then forget it.
      if (user?.user_metadata?.offers === true) {
        await db.rpc("set_marketing_opt_in", { p_on: true });
        await db.auth.updateUser({ data: { offers: null } });
      }
      return NextResponse.redirect(new URL(next, request.url));
    }
  }
  // A team member's reset link that expired: back to the admin sign-in, not the shop's.
  return NextResponse.redirect(new URL(next.startsWith("/admin/") ? "/admin/login?error=link" : "/login?error=google", request.url));
}
