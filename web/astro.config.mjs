// @ts-check
import { satteri } from "@astrojs/markdown-satteri";
import { defineConfig, sharpImageService } from "astro/config";

export default defineConfig({
  // The site's own address (cloudflare.config.ts). Canonical URLs, the install commands
  // (Commands.astro) and the sitemap come from it.
  site: "https://bismillah.ink",
  // Every page is a flat file (`about.html`, not `about/index.html`), and its URL
  // has no trailing slash. Cloudflare's assets layer serves `/about` from
  // `about.html` directly, so no URL ever answers with a redirect.
  trailingSlash: "never",
  // Stylesheets are files, never inlined, so the CSP in public/_headers can allow only
  // the site's own (`style-src 'self'`).
  build: { format: "file", inlineStylesheets: "never" },
  // A photograph is an AVIF (Photograph.astro), and a screen of the app a WebP that loses nothing
  // (captures.ts): flat colours and sharp letters are a fifth of the PNG that way.
  image: { service: sharpImageService({ webp: { lossless: true, effort: 6 } }) },
  markdown: {
    // Her page shows exactly as it was typed: no smart quotes, dashes or
    // ellipses added (AGENTS.md: save, and show, exactly what the writer typed).
    processor: satteri({ features: { smartPunctuation: false } }),
  },
  // The dev toolbar would sit over the film in every local preview.
  devToolbar: { enabled: false },
  vite: {
    // Current stable browsers. Keep native modules and CSS through minification.
    build: { target: "esnext", cssTarget: "esnext" },
    // Without a named tsconfig, Vite looks up the one that governs each file, and for
    // a file web/tsconfig.json doesn't include (anything in node_modules) it climbs
    // out of web/ to the app's root tsconfig. That extends @tsconfig/svelte, which
    // only the app installs, so a clean checkout (CI) failed to build. The site has no
    // business reading the app's config either way.
    tsconfig: "./tsconfig.json",
  },
});
