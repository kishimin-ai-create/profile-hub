import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countIn, sizesTable } from "./test-sizes.mjs";

describe("number of tests in the output of a runner", () => {
  it("reads Node, Bun and Vitest", () => {
    assert.equal(countIn("ℹ tests 122\nℹ suites 20\nℹ pass 121\nℹ fail 1"), 122);
    assert.equal(countIn("# tests 7\n# suites 2\n# pass 7"), 7);
    assert.equal(countIn(" 13 pass\n 12 fail\n 21 expect() calls"), 25);
    assert.equal(
      countIn("\u001b[2m Test Files \u001b[22m 1 passed (1)\n      Tests  3 passed (3)"),
      3,
    );
    assert.equal(countIn("      Tests  1 failed | 3 passed (4)"), 4);
  });

  it("is zero when there are no tests", () => {
    assert.equal(countIn("No test files found, exiting with code 0"), 0);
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
