# INDYUG store

Next.js 16 (App Router, TypeScript) storefront and admin for INDYUG Cold Pressed Oils, L.B. Nagar, Hyderabad.
Built by Akvega. Build plan and milestones: [PLAN.md](PLAN.md).

## Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000 and http://localhost:3000/design-system (token and component reference, not indexed).

## Design system
- Tokens: `src/styles/tokens.css` (colours, type scale, spacing, radii, shadows, motion)
- Fonts: `src/lib/fonts.ts`, self-hosted through `next/font` (Bricolage Grotesque, Figtree, Anek Telugu, DM Mono)
- Components: `src/components/ui` (Button, ArchFrame, Badge, SectionHead)
- Rules: brand voice and FSSAI copy rules live in the client folder (`INDYUG_Brand_Voice.md`)

## Stack
Supabase (Mumbai) · Razorpay + COD · Vercel · Sentry · GA4. Guest checkout always allowed.
