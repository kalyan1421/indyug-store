import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Two jobs:
// 1. Language. Store pages live under app/[lang]. English keeps its plain URLs (/shop is served from /en/shop),
//    Telugu is /te/shop, and /en/... redirects to the plain URL so each page has one address. Someone who picked
//    Telugu (LangSwitch sets the `lang` cookie) is sent from / to /te; crawlers carry no cookie.
// 2. Session. Refreshes the Supabase session cookie on the routes that read who is signed in, and sends
//    signed-out visitors from account and admin pages to sign in.
const SESSION = /^\/(account|admin|login|auth|checkout|order)(\/|$)/;

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const store = !/^\/(admin|auth)(\/|$)/.test(path); // admin and the auth callback sit outside [lang]

  if (store && (path === "/en" || path.startsWith("/en/"))) {
    const plain = request.nextUrl.clone();
    plain.pathname = path.slice(3) || "/";
    return NextResponse.redirect(plain, 308);
  }
  if (path === "/" && request.cookies.get("lang")?.value === "te") {
    const te = request.nextUrl.clone();
    te.pathname = "/te";
    return NextResponse.redirect(te);
  }

  const telugu = path === "/te" || path.startsWith("/te/");
  const page = telugu ? path.slice(3) || "/" : path; // the route without its language
  const forward = () => {
    if (!store || telugu) return NextResponse.next({ request });
    const en = request.nextUrl.clone();
    en.pathname = `/en${path === "/" ? "" : path}`;
    return NextResponse.rewrite(en, { request });
  };

  let response = forward();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!SESSION.test(page) || !url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = forward();
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });
  const { data } = await supabase.auth.getClaims(); // also refreshes an expired access token

  // Account and admin pages need a signed-in user; everything else stays open (guest checkout).
  // Roles are checked again on each admin page and in the database.
  if (/^\/(account|admin)(\/|$)/.test(page) && !page.startsWith("/admin/login") && !data?.claims) {
    const login = request.nextUrl.clone();
    // The team signs in on its own page (email + password); shoppers use the store sign-in.
    login.pathname = page.startsWith("/admin") ? "/admin/login" : telugu ? "/te/login" : "/login";
    login.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  // every page except Next.js internals, API routes, the Sentry tunnel and files (anything with a dot)
  matcher: ["/((?!_next|api|monitoring|.*\\..*).*)"],
};
