import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/format";
import { authClient } from "@/lib/supabase/auth";

// Google sign-in and the email sign-in link return here with ?code=… (PKCE). Exchange it for a session cookie, then go on.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const db = await authClient();
  if (code && db) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      await db.rpc("claim_guest_orders"); // guest orders placed with this (confirmed) email, or an older verified mobile
      return NextResponse.redirect(new URL(next, request.url));
    }
  }
  return NextResponse.redirect(new URL("/login?error=google", request.url));
}
