import eslintComments from "@eslint-community/eslint-plugin-eslint-comments";
import unusedImports from "eslint-plugin-unused-imports";

/**
 * Rules every workspace shares regardless of framework. A suppression needs a
 * reason, because one that nobody remembers the reason for never gets removed.
 */
export const baseConfig = [
  {
    plugins: {
      "unused-imports": unusedImports,
      "@eslint-community/eslint-comments": eslintComments,
    },
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],
      "@eslint-community/eslint-comments/require-description": "error",
    },
  },
];

export default baseConfig;
