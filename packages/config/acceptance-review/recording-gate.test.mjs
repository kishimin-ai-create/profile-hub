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
    const changes = [
      "acceptance/steps/a.ts",
      "apps/api/src/a.ts",
      "packages/ui/a.ts",
      "packages/types/a.ts",
      "packages/utils/a.ts",
    ];
    const shown = changes.map((path) => featuresToShow(["README.md", path], [visit, edit]));
    assert.deepEqual(shown, [
      [visit, edit],
      [visit, edit],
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
  const sentAt = "2026-12-30T10:00:00Z";
  const later = "2026-12-30T10:05:00Z";
  const earlier = "2026-12-30T09:55:00Z";
  const accepted = { features: [visit], labels: ["recording: ok"], sentAt, acceptedAt: later };
  const judge = (changes) => judgeRecording({ ...accepted, ...changes });

  it("is allowed once a person accepts the recording", () => {
    assert.equal(judge({}).state, "success");
  });

  it("waits until a person accepts it", () => {
    const { state, reason } = judge({ labels: ["area:api"], acceptedAt: "" });
    assert.equal(state, "pending");
    assert.match(reason, /recording: ok/);
  });

  it("waits again when the person takes the acceptance back", () => {
    assert.equal(judge({ labels: [] }).state, "pending");
  });

  it("does not take an acceptance from before this recording was sent", () => {
    assert.equal(judge({ acceptedAt: earlier }).state, "pending");
    assert.equal(judge({ acceptedAt: sentAt }).state, "pending");
    assert.equal(judge({ sentAt: "" }).state, "pending");
    assert.match(judge({ sentAt: "" }).reason, /not in Discord yet/);
  });

  it("is refused while a person asks for changes, even next to an acceptance", () => {
    const { state, reason } = judge({ labels: ["recording: ok", "recording: changes"] });
    assert.equal(state, "failure");
    assert.match(reason, /asked for changes/);
  });

  it("is refused when a person asks for changes without a recording", () => {
    assert.equal(judge({ features: [], labels: ["recording: changes"] }).state, "failure");
  });

  it("needs nobody when there is no recording", () => {
    assert.equal(judge({ features: [], labels: [], sentAt: "" }).state, "success");
  });

  it("explains itself within what GitHub accepts for a status", () => {
    const situations = [{}, { labels: [] }, { sentAt: "" }, { features: [] }];
    const lengths = [...situations, { labels: ["recording: changes"] }].map(
      (changes) => judge(changes).reason.length,
    );
    assert.ok(Math.max(...lengths) <= 140);
  });
});
