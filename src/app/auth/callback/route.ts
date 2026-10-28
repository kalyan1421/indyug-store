import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/format";
import { authClient } from "@/lib/supabase/auth";

// Google sign-in returns here with ?code=… (PKCE). Exchange it for a session cookie, then go on.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const db = await authClient();
  if (code && db) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      await db.rpc("claim_guest_orders"); // only matches if the account also has a verified mobile
      return NextResponse.redirect(new URL(next, request.url));
    }
  }
  return NextResponse.redirect(new URL("/login?error=google", request.url));
}
