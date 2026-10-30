import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase session cookie on the routes that read who is signed in.
// Store pages are static and don't need it, so the matcher keeps them out (except /, for the language choice).
export async function proxy(request: NextRequest) {
  // Home: someone who picked Telugu (LangSwitch sets the cookie) lands on the Telugu home.
  // Crawlers carry no cookie, so both homes stay indexable.
  if (request.nextUrl.pathname === "/") {
    if (request.cookies.get("lang")?.value !== "te") return NextResponse.next();
    const te = request.nextUrl.clone();
    te.pathname = "/te";
    return NextResponse.redirect(te);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });
  const { data } = await supabase.auth.getClaims(); // also refreshes an expired access token

  // Account and admin pages need a signed-in user; everything else stays open (guest checkout).
  // Roles are checked again on each admin page and in the database.
  if (/^\/(account|admin)(\/|$)/.test(request.nextUrl.pathname)) {
    if (!data?.claims) {
      const login = request.nextUrl.clone();
      login.pathname = "/login";
      login.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
      return NextResponse.redirect(login);
    }
  }
  return response;
}

export const config = {
  matcher: ["/", "/account/:path*", "/admin/:path*", "/login", "/auth/:path*", "/checkout", "/order/:path*"],
};
