import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ESLint, RuleTester } from "eslint";

import repositoryConfig from "./repository.mjs";
import limitCommentLines from "./rules/limit-comment-lines.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const lines = (count) => Array.from({ length: count }, (_, index) => `// line ${index + 1}`);

new RuleTester().run("limit-comment-lines", limitCommentLines, {
  valid: [
    { code: lines(5).join("\n") },
    { code: "/*\n * 2\n * 3\n * 4\n */" },
    // Two comments with a blank line or code between them are two comments.
    { code: [...lines(3), "", ...lines(3)].join("\n") },
    { code: [...lines(3), "const a = 1;", ...lines(3)].join("\n") },
    // Trailing comments describe their own line, however many follow each other.
    { code: Array.from({ length: 8 }, (_, i) => `const a${i} = 1; // ${i}`).join("\n") },
  ],
  invalid: [
    { code: lines(6).join("\n"), errors: [{ messageId: "tooLong", line: 1 }] },
    { code: "/*\n * 2\n * 3\n * 4\n * 5\n */", errors: [{ messageId: "tooLong" }] },
    // Splitting one explanation into adjacent comments does not make it shorter.
    { code: ["/*", " * 2", " */", ...lines(3)].join("\n"), errors: [{ messageId: "tooLong" }] },
  ],
});

const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: repositoryConfig });
const ruleIdsFor = async (code, filePath) => {
  const [{ messages }] = await eslint.lintText(code, { filePath });
  return messages.map(({ ruleId }) => ruleId);
};

const logic = {
  if: "if (a) b();",
  "else-less ternary": "a ? b() : c();",
  switch: "switch (a) { default: b(); }",
  for: "for (let i = 0; i < 2; i += 1) b();",
  "for...of": "for (const a of b) c(a);",
  "for...in": "for (const a in b) c(a);",
  while: "while (a) b();",
  "do...while": "do b(); while (a);",
  "&&": "a && b();",
  "||": "a || b();",
};

describe("property-based tests", () => {
  it("rejects a property nobody waits for, because it would pass whatever happens", async () => {
    assert.deepEqual(await ruleIdsFor("fc.assert(a);", "a.small.test.ts"), [
      "no-restricted-syntax",
    ]);
    assert.deepEqual(await ruleIdsFor("fc.assert(a);", "a.test.mjs"), ["no-restricted-syntax"]);
  });

  it("accepts one that is awaited or returned", async () => {
    const code =
      "export const b = async () => { await fc.assert(a); };\nexport const c = () => fc.assert(a);";
    assert.deepEqual(await ruleIdsFor(code, "a.small.test.ts"), []);
  });
});

describe("logic in tests", () => {
  Object.entries(logic).forEach(([name, code]) => {
    it(`rejects ${name} in a test file`, async () => {
      assert.deepEqual(await ruleIdsFor(code, "a.small.test.ts"), ["no-restricted-syntax"]);
    });
  });

  it("covers browser specs, acceptance tests and their steps", async () => {
    assert.deepEqual(await ruleIdsFor(logic.if, "e2e/a.spec.ts"), ["no-restricted-syntax"]);
    assert.deepEqual(await ruleIdsFor(logic.if, "acceptance/steps/a.ts"), ["no-restricted-syntax"]);
    assert.deepEqual(await ruleIdsFor(logic.if, "acceptance/a.medium.test.ts"), [
      "no-restricted-syntax",
    ]);
  });

  it("leaves product code and a test without logic alone", async () => {
    assert.deepEqual(await ruleIdsFor(logic.if, "a.ts"), []);
    assert.deepEqual(await ruleIdsFor("test.each([1])('%i', (a) => { b(a); });", "a.test.ts"), []);
  });
});

describe("acceptance tests of documents and settings", () => {
  ["README.md", "docs/release.MD", ".github/workflows/ci.yml", "compose.yaml"].forEach((path) => {
    it(`rejects ${path} in acceptance/`, async () => {
      const code = `read("${path}"); read(\`../${path}\`);`;
      assert.deepEqual(await ruleIdsFor(code, "acceptance/a.medium.test.ts"), [
        "no-restricted-syntax",
        "no-restricted-syntax",
      ]);
      assert.deepEqual(await ruleIdsFor(code, "packages/config/a.test.ts"), []);
    });
  });
});
