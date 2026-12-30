import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { ESLint } from "eslint";

import strictConfig from "./strict.mjs";

const root = join(import.meta.dirname, "../../..");
const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: strictConfig,
});
const ruleIdsFor = async (code, filePath) => {
  const [{ messages }] = await eslint.lintText(code, { filePath: join(root, filePath) });
  return messages.map(({ ruleId }) => ruleId);
};

describe("code no application covers", () => {
  it("rejects loose comparison and unused variables in a script", async () => {
    const code = "export const a = (b) => b == 1;\nconst c = 2;\n";
    assert.deepEqual(await ruleIdsFor(code, "packages/config/a.mjs"), ["eqeqeq", "no-unused-vars"]);
  });

  it("checks types in TypeScript", async () => {
    const code = "export const a = async () => 1;\na();\n";
    const ruleIds = await ruleIdsFor(code, "packages/config/playwright/browsers.ts");
    assert.ok(ruleIds.includes("@typescript-eslint/no-floating-promises"), ruleIds.join());
  });

  it("leaves the applications to their own configuration", async () => {
    assert.equal(await eslint.isPathIgnored(join(root, "apps/api/src/a.ts")), true);
  });
});
