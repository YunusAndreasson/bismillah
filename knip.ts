import type { KnipConfig } from "knip";

/**
 * Unused files, exports, types and packages: `pnpm deadcode`, part of `pnpm verify`.
 * Vitest, ESLint and the scripts in package.json are found by knip itself.
 */
export default {
  entry: [
    // The phone app's page (mobile/index.html).
    "src/mobile/main.ts",
    // Run with `node`: by hand, by a skill, by os/scripts/verify.sh or by mobile/*.sh.
    "scripts/*.ts",
    "os/scripts/*.ts",
    "os/tests/*.ts",
    "tests/mobile/{host,receive,shots,write}.ts",
    // The real-app suites. Knip would load wdio.conf.ts to find them, and that stops without a
    // built app, as on GitHub.
    "tests/wdio.conf.ts",
    "tests/e2e/**/*.e2e.ts",
    "tests/visual/**/*.visual.ts",
    "spikes/webview/*.ts",
  ],
  project: [
    "{src,scripts,spikes,tests}/**/*.{ts,svelte}",
    "os/{scripts,tests}/**/*.ts",
    "mobile/*.ts",
  ],
  vite: { config: ["vite.config.ts", "mobile/vite.config.ts"] },
  "webdriver-io": false,
  // `wdio` runs inside scripts/headless.sh, which knip can't see through, and wdio.conf.ts names
  // the others by a short name ("local", "spec").
  ignoreDependencies: ["@wdio/cli", "@wdio/local-runner", "@wdio/spec-reporter"],
  // A path from the repo's root, where the test runs it.
  ignoreUnresolved: ["os/scripts/installer.sh"],
  // The scripts start system programs (sfdisk, qemu, xdotool), which no package provides.
  exclude: ["binaries"],
  compilers: {
    // Knip's own reads only a component's imports, and so misses `ipc.applianceGate()`.
    svelte: (source: string) =>
      Array.from(source.matchAll(/<script[^>]*>(.*?)<\/script>/gs), ([, body]) => body).join("\n"),
  },
} satisfies KnipConfig;
