import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countIn, sizesTable } from "./test-sizes.mjs";

describe("number of tests in a JUnit report", () => {
  const report = (inside) =>
    `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites tests="99">${inside}</testsuites>`;

  it("counts the cases at every depth", () => {
    const one = '<testcase name="a &gt; b" time="0"/>';
    const failed = '<testcase name="c"><failure type="x">&lt;testcase&gt;</failure></testcase>';
    const inner = `<testsuite name="inner">${one}${one}</testsuite>`;
    assert.equal(
      countIn(
        report(
          `${one}<testsuite name="outer">${inner}${failed}</testsuite><testsuite><system-out>log</system-out></testsuite><testsuite/>`,
        ),
      ),
      4,
    );
  });

  it("is zero without tests, or without a report", () => {
    assert.equal(countIn(report("\n")), 0);
    assert.equal(countIn(""), 0);
  });
});

describe("table of the test sizes", () => {
  const row = (workspace, size, count, seconds) => ({ workspace, size, count, seconds });

  it("adds up the tests and the time of each size", () => {
    const table = sizesTable([
      row("api", "Small", 10, 1),
      row("config", "Small", 20, 2.25),
      row("config", "Medium", 5, 8),
      row("acceptance", "Large", 3, undefined),
    ]);
    assert.match(table, /\| Small \| 30 \| 79% \| 3\.3 s \|/);
    assert.match(table, /\| Medium \| 5 \| 13% \| 8\.0 s \|/);
    assert.match(table, /\| Large \| 3 \| 8% \| — \|/);
    assert.match(table, /\| config \| Medium \| 5 \| 8\.0 s \|/);
    assert.doesNotMatch(table, /upside down/);
    assert.match(table, /— \|\n\n\| Workspace/);
  });

  it("says so when a larger size has more tests than a smaller one", () => {
    assert.match(
      sizesTable([row("api", "Small", 1, 1), row("api", "Medium", 2, 1)]),
      /upside down/,
    );
  });

  it("does not when both have as many", () => {
    const table = sizesTable([row("api", "Small", 2, 1), row("api", "Medium", 2, 1)]);
    assert.doesNotMatch(table, /upside down/);
  });

  it("works without any test", () => {
    assert.match(sizesTable([]), /\| Small \| 0 \| 0% \| 0\.0 s \|/);
  });
});
