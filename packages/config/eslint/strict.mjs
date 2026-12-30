import { join } from "node:path";
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

const root = join(import.meta.dirname, "../../..");
const scripts = ["*.{js,mjs}", "acceptance/**/*.{js,mjs}", "packages/**/*.{js,mjs}"];
const typed = ["*.{ts,mts}", "acceptance/**/*.ts", "packages/**/*.{ts,tsx,mts}"];

// Locked before these rules existed. No other file may be added here.
const ignores = ["acceptance/issue-3-frontend-lint-baseline.medium.test.ts"];

const strictRules = {
  "array-callback-return": "error",
  complexity: ["error", 10],
  "consistent-return": "error",
  curly: "error",
  "default-case-last": "error",
  eqeqeq: ["error", "always"],
  "max-depth": ["error", 3],
  "max-params": ["error", 4],
  "no-await-in-loop": "error",
  "no-else-return": "error",
  "no-implicit-coercion": "error",
  "no-nested-ternary": "error",
  "no-param-reassign": "error",
  "no-shadow": "error",
  "no-useless-return": "error",
  "no-var": "error",
  "object-shorthand": "error",
  "prefer-const": "error",
  "prefer-template": "error",
};

/**
 * Rules for the code no application covers. The applications bring their own configuration, with
 * the rules of their framework.
 */
export const strictConfig = [
  {
    files: [...scripts, ...typed],
    ignores,
    languageOptions: { globals: globals.node },
    rules: { ...js.configs.recommended.rules, ...strictRules },
  },
  ...[...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked].map(
    (config) => ({ ...config, files: typed, ignores }),
  ),
  {
    files: typed,
    ignores,
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: root } },
  },
];

export default strictConfig;
