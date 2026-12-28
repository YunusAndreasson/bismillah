import { bindings, defineConfig } from "cf/config";

// A static site: every request for a file is answered from ./dist, which costs no Worker
// invocation. The one script answers what isn't a file, with the 404 page. Ship with
// `pnpm ship`, never a bare `cf deploy` (AGENTS.md).
export default defineConfig({
  worker: {
    name: "bismillah",

    // At or before the installed workerd's build date, so `pnpm preview` runs it.
    compatibilityDate: "2026-10-23",

    // No `assets.notFoundHandling`: Cloudflare would then answer the 404s itself, with the
    // caching public/_headers gives the address, and a browser would keep a missing /_astro/
    // or /media/ file as missing for a year. The folder is in wrangler.config.ts.
    entrypoint: "./src/worker.ts",
    env: { ASSETS: bindings.assets() },

    // The site's own address, and its only one. `cf deploy` creates the DNS record and
    // certificate for a custom domain in the account's bismillah.ink zone, which has to
    // exist first (scripts/ship.sh checks). workers.dev stays off, because its address is
    // <name>.<account>.workers.dev and names the account; per-version preview URLs stay
    // off too, as each would be another public copy of the site.
    domains: ["bismillah.ink"],
    workersDev: false,
    previewUrls: false,
  },
});
