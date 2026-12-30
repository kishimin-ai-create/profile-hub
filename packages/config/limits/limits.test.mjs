import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { acceptanceProblems } from "./acceptance-size.mjs";
import { countCriteria, criteriaProblems } from "./issue-criteria.mjs";

const issue = (count, number = 1) => ({
  number,
  body: [
    "## Problem",
    "- [ ] not a criterion",
    "## Acceptance criteria",
    ...Array.from({ length: count }, (_, index) => `- [ ] criterion ${index + 1}`),
    "## Out of scope",
    "- not a criterion",
  ].join("\r\n"),
});

describe("acceptance criteria of an issue", () => {
  it("counts only the items of its section", () => {
    assert.equal(countCriteria(issue(3).body), 3);
  });

  it("counts checked, plain and numbered items, and groups under a subheading", () => {
    const body = "### Acceptance Criteria\n- [x] a\n* b\n1. c\n#### API\n  - [ ] d\n### Notes\n- e";
    assert.equal(countCriteria(body), 4);
  });

  it("does not count the details below an item", () => {
    assert.equal(countCriteria("## Acceptance criteria\n- [ ] a\n  - detail\n"), 1);
  });

  it("finds none without the section or the body", () => {
    assert.equal(countCriteria("- [ ] a"), 0);
    assert.equal(countCriteria(null), 0);
  });

  it("accepts seven and names the issue that has more", () => {
    assert.deepEqual(criteriaProblems([issue(7)]), []);
    const [problem, ...others] = criteriaProblems([issue(7), issue(8, 42)]);
    assert.match(problem, /#42 .*8/);
    assert.deepEqual(others, []);
  });
});

describe("size of the acceptance tests", () => {
  const test = { path: "acceptance/a.medium.test.ts", lines: 100 };

  it("accepts as much support code as test code", () => {
    assert.deepEqual(acceptanceProblems([test, { path: "acceptance/stub.ts", lines: 100 }]), []);
  });

  it("rejects more support code than test code", () => {
    const [problem] = acceptanceProblems([test, { path: "acceptance/stub.ts", lines: 101 }]);
    assert.match(problem, /101.*100/);
  });

  it("counts browser specs as tests", () => {
    const files = [
      { path: "acceptance/a.spec.ts", lines: 5 },
      { path: "acceptance/pages/home.ts", lines: 5 },
    ];
    assert.deepEqual(acceptanceProblems(files), []);
  });
});
