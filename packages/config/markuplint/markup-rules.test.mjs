import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { MLEngine } from "markuplint";

const applications = join(import.meta.dirname, "../../../apps");

const reportedIn = async (application, markup) => {
  const file = await MLEngine.toMLFile({
    sourceCode: `export const Example = ({ names, pick }) => ${markup};\n`,
    name: "example.tsx",
    workspace: join(applications, application, "src"),
  });
  const { violations } = await new MLEngine(file, { locale: "en" }).exec();
  // Two presets may report the same problem.
  return [...new Set(violations.map(({ ruleId }) => ruleId))];
};

["admin-web", "public-web"].forEach((application) => {
  describe(`markup rules of ${application}`, () => {
    it("rejects an element where HTML does not allow it", async () => {
      const markup = '<button type="button"><a href="/news">News</a></button>';
      assert.deepEqual(await reportedIn(application, markup), ["permitted-contents"]);
    });

    it("rejects a picture without a text alternative", async () => {
      const markup = '<img src="/cat.png" width={10} height={10} />';
      assert.deepEqual(await reportedIn(application, markup), ["require-attr"]);
    });

    it("rejects a button without a name", async () => {
      const markup = '<button type="button" />';
      assert.deepEqual(await reportedIn(application, markup), ["require-accessible-name"]);
    });

    it("accepts a click handler, a list of values and a picture with a text alternative", async () => {
      const markup = `<main>
        <img src="/cat.png" alt="A cat" width={10} height={10} />
        <button type="button" onClick={pick}>Pick</button>
        <ul>{names.map((name) => <li key={name}>{name}</li>)}</ul>
      </main>`;
      assert.deepEqual(await reportedIn(application, markup), []);
    });
  });
});
