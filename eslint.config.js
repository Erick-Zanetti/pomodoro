// @ts-check
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

// typescript-eslint loads the `typescript` package for its parser. TypeScript 7 no longer
// ships a JS API, so package.json aliases `typescript` to @typescript/typescript6 (the
// official 6.0 API package) and installs 7.0 as @typescript/native, which provides the
// `tsc` used by `npm run build`.

const reactHooksRecommended = reactHooks.configs.flat["recommended-latest"];

// Every react-hooks rule (including the React Compiler ones such as set-state-in-effect,
// refs, purity and preserve-manual-memoization) is promoted to `error`, so a preset
// change that downgrades one of them to `warn` cannot slip through.
const reactHooksAllErrors = Object.fromEntries(
  Object.keys(reactHooksRecommended.rules ?? {}).map((rule) => [rule, "error"]),
);

export default defineConfig([
  globalIgnores(["dist", "coverage"]),
  {
    files: ["**/*.{ts,tsx,js}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooksRecommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: reactHooksAllErrors,
  },
]);
