import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import ts from "typescript-eslint";
import svelte from "eslint-plugin-svelte";
import globals from "globals";
import svelteConfig from "./svelte.config.js";

export default defineConfig(
  {
    ignores: [
      "dist/",
      "target/",
      "src-tauri/",
      "mobile/src-tauri/",
      "mobile/dist/",
      "spikes/",
      "os/spikes/",
      "os/out/",
      "os/cache/",
      "os/mkosi/",
      "node_modules/",
      "fonts/",
      "coverage/",
      "test-results/",
      "packaging/arch/src/",
      "packaging/arch/pkg/",
      "packaging/arch/bismillah/",
      // The website has its own root, tools and gate (web/AGENTS.md).
      "web/",
    ],
  },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  js.configs.recommended,
  ...ts.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    files: [
      "src/**/*.ts",
      "src/**/*.svelte",
      "tests/**/*.ts",
      "scripts/**/*.ts",
      "os/scripts/**/*.ts",
      "os/tests/**/*.ts",
      "knip.ts",
      "vite.config.ts",
    ],
    extends: [ts.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: [".svelte"],
      },
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.svelte"],
    ignores: ["src/core/ipc.ts", "src/mobile/bridge.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@tauri-apps/api/core",
              importNames: ["invoke"],
              message:
                "Call Rust through src/core/ipc.ts, or src/mobile/bridge.ts on the phone, so that command names and payloads are typed in one place.",
            },
          ],
        },
      ],
    },
  },
  ...svelte.configs.recommended,
  {
    files: ["**/*.svelte", "**/*.svelte.ts"],
    languageOptions: {
      parserOptions: { parser: ts.parser, extraFileExtensions: [".svelte"], svelteConfig },
    },
    // The Svelte rule understands reactive let bindings and $props().
    rules: { "prefer-const": "off", "svelte/prefer-const": "error" },
  },
);
