import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

const root = mkdtempSync(join(tmpdir(), "profile-hub-recording-"));
after(() => rmSync(root, { recursive: true, force: true }));

const run = (script, { input = "", env = {} }) =>
  execFileSync("node", [join(import.meta.dirname, script)], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, ...env },
    input,
  });

mkdirSync(join(root, "acceptance/features"), { recursive: true });
["visit.feature", "edit.feature", "notes.txt"].forEach((name) => {
  writeFileSync(join(root, "acceptance/features", name), "");
});
execFileSync("git", ["init", "--quiet"], { cwd: root });
execFileSync("git", ["add", "."], { cwd: root });

describe("scripts of the recording review", () => {
  it("print the features to show, one on each line", () => {
    const changed = "acceptance/features/visit.feature\nREADME.md\n";
    assert.equal(
      run("choose-features.mjs", { input: changed }),
      "acceptance/features/visit.feature\n",
    );
    assert.equal(
      run("choose-features.mjs", { input: "apps/api/a.ts\n" }),
      "acceptance/features/edit.feature\nacceptance/features/visit.feature\n",
    );
  });

  it("print the state of the commit and then its reason", () => {
    const sent = { FEATURES: "a.feature", SENT_AT: "2026-12-30T10:00:00Z" };
    const answer = { LABELS: "area:api\nrecording: ok\n", ACCEPTED_AT: "2026-12-30T10:05:00Z" };
    const accepted = run("judge-recording.mjs", { env: { ...sent, ...answer } });
    assert.match(accepted, /^success\n.*accepted it\.\n$/);
    const waiting = run("judge-recording.mjs", { env: sent });
    assert.match(waiting, /^pending\n/);
    const without = run("judge-recording.mjs", { env: { FEATURES: "" } });
    assert.match(without, /^success\n.*no recording/);
  });
});
