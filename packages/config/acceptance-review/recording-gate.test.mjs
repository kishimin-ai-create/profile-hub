import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { featuresToShow, judgeRecording } from "./recording-gate.mjs";

const visit = "acceptance/features/visit.feature";
const edit = "acceptance/features/edit.feature";

describe("features that a pull request shows", () => {
  it("shows only the features it changes", () => {
    assert.deepEqual(featuresToShow([visit, "apps/api/src/a.ts"], [visit, edit]), [visit]);
  });

  it("shows every feature when it changes only what they run on", () => {
    const changes = ["acceptance/steps/a.ts", "apps/api/src/a.ts", "packages/ui/a.ts"];
    const shown = changes.map((path) => featuresToShow(["README.md", path], [visit, edit]));
    assert.deepEqual(shown, [
      [visit, edit],
      [visit, edit],
      [visit, edit],
    ]);
  });

  it("shows nothing for a removed feature or for other files", () => {
    assert.deepEqual(featuresToShow([edit, "README.md", "docs/apps/a.md"], [visit]), []);
  });
});

describe("merging a pull request with a recording", () => {
  const stateOf = (features, labels, added) => judgeRecording(features, labels, added).state;

  it("waits until a person accepts the recording", () => {
    const { state, reason } = judgeRecording([visit], ["area:api"], "area:api");
    assert.equal(state, "pending");
    assert.match(reason, /recording: ok/);
  });

  it("is allowed once a person accepts it", () => {
    assert.equal(stateOf([visit], ["recording: ok"], "recording: ok"), "success");
  });

  it("does not take an answer to an older recording", () => {
    assert.equal(stateOf([visit], ["recording: ok"], undefined), "pending");
  });

  it("is refused while a person asks for changes, even next to an acceptance", () => {
    const labels = ["recording: ok", "recording: changes"];
    const { state, reason } = judgeRecording([visit], labels, "recording: ok");
    assert.equal(state, "failure");
    assert.match(reason, /asked for changes/);
  });

  it("is refused when a person asks for changes without a recording", () => {
    assert.equal(stateOf([], ["recording: changes"], "recording: changes"), "failure");
  });

  it("needs nobody when there is no recording", () => {
    assert.equal(stateOf([], [], undefined), "success");
  });

  it("explains itself within what GitHub accepts for a status", () => {
    const reasons = [
      judgeRecording([visit], [], undefined),
      judgeRecording([visit], ["recording: ok"], "recording: ok"),
      judgeRecording([visit], ["recording: changes"], undefined),
      judgeRecording([], [], undefined),
    ].map(({ reason }) => reason.length);
    assert.ok(Math.max(...reasons) <= 140);
  });
});
