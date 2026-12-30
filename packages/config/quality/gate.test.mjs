import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { auditProblems, mutationProblems, survivorsIn, unexplainedIn } from "./gate.mjs";

const mutant = (status, line = 3) => ({
  status,
  mutatorName: "ConditionalExpression",
  replacement: "true",
  location: { start: { line } },
});

describe("record of the test audit", () => {
  const messages = [
    "feat: a\n\nWhy.",
    "test: record the audit\n\nNothing missing.\n\nTest-Audit: abc",
  ];

  it("accepts the audit of exactly this content", () => {
    assert.deepEqual(auditProblems(messages, "abc"), []);
  });

  it("asks for an audit when there is none, or the content changed after it", () => {
    assert.match(auditProblems(["feat: a"], "abc")[0], /test-audit/);
    assert.match(auditProblems(messages, "abcd")[0], /test-audit/);
  });
});

describe("result of the mutation test", () => {
  it("accepts a passed run of exactly this content", () => {
    assert.deepEqual(mutationProblems({ tree: "abc", problems: [] }, "abc"), []);
  });

  it("asks for a run when there is none or the content changed after it", () => {
    assert.match(mutationProblems(undefined, "abc")[0], /test:mutation/);
    assert.match(mutationProblems({ tree: "old", problems: [] }, "abc")[0], /test:mutation/);
  });

  it("repeats what the run found", () => {
    assert.deepEqual(mutationProblems({ tree: "abc", problems: ["a.ts:3"] }, "abc"), ["a.ts:3"]);
  });
});

describe("mutants", () => {
  it("reports those no test noticed, with their place and what changed", () => {
    const statuses = ["Killed", "Timeout", "Ignored", "CompileError", "Survived", "NoCoverage"];
    const files = { "src/a.ts": { mutants: statuses.map((status) => mutant(status)) } };
    const survivors = survivorsIn("apps/api", { files });
    assert.equal(survivors.length, 2);
    assert.match(survivors[0], /apps\/api\/src\/a\.ts:3 .*ConditionalExpression.*true/);
  });

  it("asks for the reason of a mutant that is left out, one line at a time", () => {
    const source = [
      "// Stryker disable next-line ConditionalExpression: both ways give an empty list",
      "// Stryker disable next-line all",
      "// Stryker disable all: too slow",
      "/* Stryker disable next-line all: a reason */",
    ].join("\n");
    assert.deepEqual(
      unexplainedIn("a.ts", source).map((problem) => problem.split(" ")[0]),
      ["a.ts:2", "a.ts:3", "a.ts:4"],
    );
  });
});
