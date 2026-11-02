# ADR-0001: Language routing — keep /te URLs, fix the Instant errors

**Status:** Accepted (Option A) — 2026-11-02, Kalyan chose to keep Telugu URLs for search
**Date:** 2026-11-02
**Deciders:** Kalyan (Akvega), Satish (INDYUG)

## Context

Every store page lives under `app/[lang]`. English is served at the plain URL (`proxy.ts` rewrites `/shop` to `/en/shop`) and Telugu at a second copy, `/te/shop`. Seventeen pages read `params.lang`, 27 client components read `useLang()`, and 13 call `getCatalog(lang)` (cached with `"use cache"`).

Problems this causes:

- Next.js 16 `cacheComponents` raises the "Instant: URL data accessed outside `<Suspense>`" error on every store route, because the whole tree depends on `params.lang`.
- Any dotted path (`/favicon.ico`, `/apple-touch-icon.png`) skips the proxy and arrives as a "language". On 2026-11-02 that crashed the home page until guards were added.
- Two URLs for every page: duplicate sitemap entries, hreflang upkeep, `localize()` on every link, and a language segment threaded through every page.
- The client wants one site with a language switch, not separate Telugu pages.

Constraints: a small shop (tens of orders a day) on Vercel, catalogue data already cached per language, and Telugu copy still a draft awaiting native review.

## Decision

Keep `app/[lang]` with English at plain URLs and Telugu at `/te/...`, so Telugu pages can rank in Google with hreflang. Fix the structure inside it instead:

- Opt the store routes out of Next.js 16 instant navigation (`export const instant = false` on `app/[lang]/layout.tsx`, the store layout and each page), as the admin already does. Pages stay prerendered per language; links wait for the server render instead of showing a skeleton.
- Reject non-language segments in one place (`proxy.ts` plus a shared `langOf(params)` helper that 404s) instead of per-page guards.
- Keep `localize()` as the only way links get their language.

Option B (one URL, cookie language) was recommended but not chosen; it stays documented below in case Telugu search traffic turns out not to matter.

## Options considered

### Option A: Keep `/te` URLs, only fix the Instant errors
| Dimension | Assessment |
|---|---|
| Complexity | Low (Suspense boundaries or `instant = false` per route) |
| Cost | Hours |
| SEO | Telugu pages stay indexable with hreflang |
| Fit with request | Poor: the client asked to remove the separate Telugu pages |

**Pros:** smallest change; Telugu search traffic possible.
**Cons:** keeps the duplicate structure, the dotted-path trap and `localize()` everywhere.

### Option B: One URL, language from a cookie read on the server (recommended)
| Dimension | Assessment |
|---|---|
| Complexity | Medium, but mechanical: `(await params).lang` becomes `await getLang()` |
| Cost | About a day including verification |
| Performance | Store pages render per request (they read a cookie). Catalogue data stays cached, so the database is not hit; per-request render cost is negligible at this traffic |
| SEO | Google indexes English only. Telugu is a reading preference, not a search target |

**Pros:** one URL per page; server-rendered Telugu with no English flash; the `[lang]` and favicon class of bugs disappears; `localize()` and hreflang go away.
**Cons:** pages lose full static prerendering (they stream instead); no Telugu search results.

### Option C: One URL, static English HTML, Telugu swapped in the browser
| Dimension | Assessment |
|---|---|
| Complexity | High: every server-rendered string must move into client components |
| Performance | Fully static |
| UX | English flashes before Telugu on every load |

**Pros:** keeps static HTML.
**Cons:** rewrites most pages, flash of the wrong language, and Telugu text never server-rendered.

## Trade-off analysis

A is cheapest but ignores the request. C buys static HTML at the cost of a rewrite and a visible flash. B gives the requested structure with a mechanical change. The only real cost is giving up static prerendering for store pages, which this shop's traffic does not need, since the expensive part (the catalogue query) stays cached. Losing Telugu search pages is acceptable while the Telugu copy is still a draft.

## Consequences

- Telugu keeps its own indexable pages and hreflang; sitemap keeps both languages.
- Every store page reads its language through `langOf(params)`, which validates and 404s, so a dotted path like `/favicon.ico` cannot crash a page.
- The Instant errors are fixed with `instant = false`, not Suspense. Tried first: a Suspense boundary (layout or `loading.tsx`) starts streaming with a 200 before `notFound()` runs, so `/x.png`, `/oils/nope` and unknown area pages became soft 404s. Blocking keeps real 404 status codes, which matters more for SEO than skeleton transitions.
- Revisit Option B if the Telugu pages get little search traffic after launch.

## Action items

1. [x] Add `langOf(params)` in `src/lib/i18n.ts` (await, validate, `notFound()`); use it in every store page, its `generateMetadata`, and both layouts; remove the ad-hoc guards
2. [x] `export const instant = false` on `app/[lang]/layout.tsx`, `app/[lang]/(store)/layout.tsx` and each store page that reads params
3. [x] No `instant-shell-url-data` errors in dev after loading and clicking through store pages in both languages; bad paths return 404
4. [x] Add `app/favicon.ico` and `app/apple-icon.png` from the brand drop icon
