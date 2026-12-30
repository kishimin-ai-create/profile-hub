import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { changedLines, hasCode, mutationTargets } from "./changes.mjs";

const diff = [
  "diff --git a/apps/api/src/a.ts b/apps/api/src/a.ts",
  "--- a/apps/api/src/a.ts",
  "+++ b/apps/api/src/a.ts",
  "@@ -1,0 +2,13 @@ function",
  "+++ looks like a header",
  "@@ -9 +12 @@",
  "@@ -20,2 +22,0 @@",
  "diff --git a/old.ts b/old.ts",
  "--- a/old.ts",
  "+++ /dev/null",
  "@@ -1,2 +0,0 @@",
  "diff --git a/moved.ts b/moved.ts",
  "similarity index 100%",
  "diff --git a/shorter.ts b/shorter.ts",
  "+++ b/shorter.ts",
  "@@ -1,2 +0,0 @@",
].join("\n");

describe("changed lines", () => {
  it("reads the added ranges of each file, and nothing that was deleted", () => {
    assert.deepEqual(changedLines(diff), new Map([["apps/api/src/a.ts", ["2-14", "12-12"]]]));
  });
});

describe("mutation targets", () => {
  const targetsOf = (...paths) => mutationTargets(new Map(paths.map((path) => [path, ["1-2"]])));

  it("groups the source by workspace, with paths inside it", () => {
    assert.deepEqual(
      targetsOf("apps/api/src/a.ts", "apps/api/src/b.ts", "apps/admin-web/src/c.tsx"),
      new Map([
        ["apps/api", ["src/a.ts:1-2", "src/b.ts:1-2"]],
        ["apps/admin-web", ["src/c.tsx:1-2"]],
      ]),
    );
  });

  it("takes the scripts of the shared configuration", () => {
    assert.equal(targetsOf("packages/config/limits/gherkin.mjs").size, 1);
  });

  it("takes the shared packages", () => {
    assert.equal(targetsOf("packages/ui/src/button/button.tsx", "packages/utils/src/a.ts").size, 2);
  });

  it("keeps source whose name only begins like something left out", () => {
    const paths = [
      "apps/api/src/a.test.ts.ts",
      "apps/admin-web/src/main.tsx.ts",
      "packages/config/limits/discord.mjs.mjs",
    ];
    assert.deepEqual([...targetsOf(...paths).values()].flat().length, paths.length);
  });

  it("leaves out tests, stories, generated code, settings and what only starts a program", () => {
    const paths = [
      "apps/api/src/a.small.test.ts",
      "apps/admin-web/src/a.stories.tsx",
      "apps/admin-web/src/gen/a.ts",
      "apps/admin-web/src/api/endpoints/a.ts",
      "apps/admin-web/src/tests/setup.ts",
      "apps/admin-web/src/main.tsx",
      "apps/admin-web/src/vite-env.d.ts",
      "apps/admin-web/vite.config.ts",
      "packages/config/limits/check-acceptance-size.mjs",
      "packages/config/eslint/strict.mjs",
      "packages/config/limits/a.test.mjs",
      "README.md",
    ];
    assert.equal(targetsOf(...paths).size, 0);
  });
});

describe("whether a change needs the gate", () => {
  it("does for code and tests, but not for documents", () => {
    assert.equal(hasCode(["README.md", "docs/a.md", "bun.lock", "a.ts.md"]), false);
    assert.equal(hasCode(["packages/config/a.mjs"]), true);
    assert.equal(hasCode(["README.md", "apps/api/src/a.small.test.ts"]), true);
  });
});
