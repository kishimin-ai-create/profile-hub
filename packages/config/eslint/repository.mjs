import tseslint from "typescript-eslint";

import limitCommentLines from "./rules/limit-comment-lines.mjs";

const logicInTests = [
  {
    selector:
      "IfStatement, ConditionalExpression, SwitchStatement, ForStatement, ForInStatement, ForOfStatement, WhileStatement, DoWhileStatement",
    message: "A test has no branches or loops. Use test.each, or write the cases out.",
  },
  {
    selector: "LogicalExpression[operator=/^(&&|\\|\\|)$/]",
    message: "A test has no && or ||. Assert each value on its own.",
  },
];

const documentsAndSettings = [
  {
    selector:
      ":matches(Literal[value=/\\.(md|ya?ml)$/i], TemplateElement[value.raw=/\\.(md|ya?ml)$/i])",
    message:
      "An acceptance test checks behaviour. Check a document in review, a setting in an ordinary test.",
  },
];

/**
 * Limits for the whole repository, since no workspace covers `acceptance/`. Run
 * with `--no-inline-config`, so that disable comments cannot lift them.
 */
export const repositoryConfig = [
  {
    ignores: [
      "**/dist/**",
      "**/coverage/**",
      "**/storybook-static/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "**/.features-gen/**",
      "**/public/mockServiceWorker.js",
      "**/src/{gen,models}/**",
      "**/src/api/endpoints/**",
    ],
  },
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,tsx}"],
    languageOptions: { parser: tseslint.parser },
    plugins: { repository: { rules: { "limit-comment-lines": limitCommentLines } } },
    rules: { "repository/limit-comment-lines": "error" },
  },
  {
    files: ["**/*.{test,spec}.{js,mjs,ts,tsx}", "acceptance/steps/**/*.ts"],
    rules: { "no-restricted-syntax": ["error", ...logicInTests] },
  },
  {
    files: ["acceptance/**/*.{js,mjs,ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...documentsAndSettings] },
  },
  {
    files: ["acceptance/**/*.{test,spec}.{js,mjs,ts,tsx}", "acceptance/steps/**/*.ts"],
    rules: { "no-restricted-syntax": ["error", ...logicInTests, ...documentsAndSettings] },
  },
  {
    // Locked before these limits existed. No other file may be added here.
    files: ["acceptance/issue-3-frontend-lint-baseline.medium.test.ts"],
    rules: { "repository/limit-comment-lines": "off", "no-restricted-syntax": "off" },
  },
];

export default repositoryConfig;
