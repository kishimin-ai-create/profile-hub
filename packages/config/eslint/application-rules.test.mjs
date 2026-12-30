import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { ESLint } from "eslint";

const root = join(import.meta.dirname, "../../..");
const errorSeverity = 2;

const severityOf = async (application, path, rule) => {
  const cwd = join(root, "apps", application);
  const { rules } = await new ESLint({ cwd }).calculateConfigForFile(join(cwd, path));
  return rules[rule]?.[0];
};

const reportedIn = async (application, path, code) => {
  const cwd = join(root, "apps", application);
  const [{ messages }] = await new ESLint({ cwd }).lintText(code, { filePath: join(cwd, path) });
  return messages.map(({ ruleId }) => ruleId);
};

const required = {
  "local/prefer-object-derived-union": "src/components/a.tsx",
  "local/limit-props-keys": "src/components/a.tsx",
  "local/require-blank-line-between-form-fields": "src/components/a.tsx",
  "local/prefer-named-exports-in-utils": "src/utils/a.ts",
  "local/prefer-generated-image-msw-handler": "src/tests/a.small.test.ts",
  "no-restricted-syntax": "src/utils/a.ts",
  "boundaries/dependencies": "src/features/a/index.ts",
};

// The rules have tests of their own. These show that the applications really switch them on.
["admin-web", "public-web"].forEach((application) => {
  describe(`rules of ${application}`, () => {
    Object.entries(required).forEach(([rule, path]) => {
      it(`reports ${rule} as an error`, async () => {
        assert.equal(await severityOf(application, path, rule), errorSeverity);
      });
    });

    it("rejects shared code that imports the application", async () => {
      const code = 'import { App } from "../app/App";\n\nexport const shared = App;\n';
      const reported = await reportedIn(application, "src/tests/setup.ts", code);
      assert.deepEqual(reported, ["boundaries/dependencies"]);
    });
  });
});
