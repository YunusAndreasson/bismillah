import { defineConfig } from "cf/config";

// A static site: no Worker script, only assets. Every request is a file from ./dist,
// which costs no Worker invocation and has no request-time code to break. Ship with
// `pnpm ship`, never a bare `cf deploy` (AGENTS.md).
export default defineConfig({
  worker: {
    name: "bismillah",

    // At or before the installed workerd's build date, so `pnpm preview` runs it.
    compatibilityDate: "2026-10-23",

    // The folder isn't named here: `cf deploy ./dist` and `pnpm preview` name it.
    // Astro writes a real 404.html. This is the static-site mode, NOT
    // "single-page-application", which would answer 200 to every unknown path.
    assets: { notFoundHandling: "404-page" },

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
