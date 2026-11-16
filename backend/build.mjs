// Bundles the API service into one file: node backend/dist/server.cjs
//
// The API reuses the storefront's server code (src/lib/*: Razorpay checks, order recording, emails) instead of
// copying it, so the two can never drift. That code was written for Next.js, so a few Next-only imports are
// swapped for small stand-ins in backend/src/shims while bundling. The storefront itself is untouched.
import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const shim = (name) => path.join(root, "src", "shims", name);

const swaps = {
  "server-only": shim("empty.ts"),
  "next/cache": shim("next-cache.ts"),
  "next/server": shim("next-server.ts"),
  "next/headers": shim("next-headers.ts"),
  "next/navigation": shim("next-navigation.ts"),
  "@sentry/nextjs": shim("sentry.ts"),
};

const shims = {
  name: "next-shims",
  setup(b) {
    b.onResolve({ filter: /^(server-only|next\/(cache|server|headers|navigation)|@sentry\/nextjs)$/ }, (args) => ({ path: swaps[args.path] }));
    // orders.server.ts imports the storefront's cached catalogue; the API never reads it, so it gets a stub.
    b.onResolve({ filter: /^\.\/catalog$/ }, (args) => (args.importer.endsWith(path.join("lib", "orders.server.ts")) ? { path: shim("catalog.ts") } : undefined));
  },
};

await build({
  entryPoints: [path.join(root, "src", "server.ts")],
  outfile: path.join(root, "dist", "server.cjs"),
  bundle: true,
  platform: "node",
  target: "node24",
  format: "cjs",
  tsconfig: path.join(root, "..", "tsconfig.json"),
  plugins: [shims],
  sourcemap: true,
  legalComments: "none",
  logLevel: "info",
});
