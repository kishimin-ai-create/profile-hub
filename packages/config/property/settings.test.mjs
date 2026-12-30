import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as fc from "fast-check";

import { settingsFrom } from "./settings.mjs";

describe("settings of the property-based tests", () => {
  it("are the same every time, unless the environment says otherwise", () => {
    assert.deepEqual(settingsFrom({}), { seed: 1, numRuns: 100 });
    assert.deepEqual(settingsFrom({ PROPERTY_SEED: "42", PROPERTY_RUNS: "2000" }), {
      seed: 42,
      numRuns: 2000,
    });
  });

  it("refuse what is not a whole number, which would fall back to chance", () => {
    assert.throws(() => settingsFrom({ PROPERTY_SEED: "today" }), /PROPERTY_SEED/);
    assert.throws(() => settingsFrom({ PROPERTY_RUNS: "" }), /PROPERTY_RUNS/);
  });

  it("reach the tests", () => {
    assert.deepEqual(fc.readConfigureGlobal(), settingsFrom(process.env));
  });
});
