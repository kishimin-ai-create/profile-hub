import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { acceptanceProblems } from "./acceptance-size.mjs";
import { countCriteria, criteriaProblems } from "./issue-criteria.mjs";

const scenario = (index) =>
  `  シナリオ: ${index} つ目\n    前提 a\n    もし b\n    ならば c`;
const issue = (count, number = 1) => ({
  number,
  body: [
    "## Problem",
    "- [ ] not a criterion",
    "## Acceptance criteria",
    "```gherkin",
    "# language: ja",
    "機能: 例",
    ...Array.from({ length: count }, (_, index) => scenario(index + 1)),
    "```",
    "## Engineering checks",
    "- [ ] lint passes",
  ].join("\r\n"),
});

describe("acceptance criteria of an issue", () => {
  it("counts the scenarios of its section only", () => {
    assert.equal(countCriteria(issue(3).body), 3);
  });

  it("counts English scenarios and outlines, but not their examples", () => {
    const body =
      "## Acceptance criteria\n Scenario: a\n Scenario Outline: b\n Examples:\n  | x |\n シナリオアウトライン: c";
    assert.equal(countCriteria(body), 3);
  });

  it("finds none without the section or the body", () => {
    assert.equal(countCriteria("シナリオ: a"), 0);
    assert.equal(countCriteria(null), 0);
  });

  it("accepts seven scenarios and names the issue that has more", () => {
    assert.deepEqual(criteriaProblems([issue(7)]), []);
    const [problem, ...others] = criteriaProblems([issue(7), issue(8, 42)]);
    assert.match(problem, /#42 .*8/);
    assert.deepEqual(others, []);
  });

  it("rejects criteria that are a list instead of scenarios", () => {
    const [problem] = criteriaProblems([
      { number: 5, body: "## Acceptance criteria\n- [ ] the page opens" },
    ]);
    assert.match(problem, /#5 .*Gherkin/);
  });

  it("accepts an issue without behaviour to accept", () => {
    assert.deepEqual(
      criteriaProblems([{ number: 6, body: "## Engineering checks\n- [ ] a" }]),
      [],
    );
  });
});

describe("size of the acceptance tests", () => {
  const test = { path: "acceptance/features/a.feature", lines: 100 };

  it("accepts as much support code as test code", () => {
    assert.deepEqual(acceptanceProblems([test, { path: "acceptance/stub.ts", lines: 100 }]), []);
  });

  it("rejects more support code than test code", () => {
    const [problem] = acceptanceProblems([test, { path: "acceptance/stub.ts", lines: 101 }]);
    assert.match(problem, /101.*100/);
  });

  it("counts features and their steps as tests", () => {
    const files = [
      { path: "acceptance/features/home.feature", lines: 5 },
      { path: "acceptance/steps/home.ts", lines: 5 },
      { path: "acceptance/support/server.ts", lines: 10 },
    ];
    assert.deepEqual(acceptanceProblems(files), []);
  });

  it("rejects a new acceptance test that is not written in Gherkin", () => {
    const [problem] = acceptanceProblems([{ path: "acceptance/b.spec.ts", lines: 1 }]);
    assert.match(problem, /b\.spec\.ts.*Gherkin/);
  });
});
