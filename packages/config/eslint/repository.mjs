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
  {
    selector:
      "ExpressionStatement > CallExpression[callee.object.name='fc'][callee.property.name='assert']",
    message: "Await fc.assert. Otherwise the test passes even when the property is wrong.",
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
      "**/.stryker-tmp/**",
      "**/reports/**",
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
];

export default repositoryConfig;
