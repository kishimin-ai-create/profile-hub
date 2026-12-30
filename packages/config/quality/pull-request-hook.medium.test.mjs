import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";

const here = import.meta.dirname;
const root = mkdtempSync(join(tmpdir(), "profile-hub-gate-"));
after(() => rmSync(root, { recursive: true, force: true }));

const person = { NAME: "a", EMAIL: "a@example.com" };
const env = {
  ...process.env,
  BASE_REF: "base",
  GIT_AUTHOR_NAME: person.NAME,
  GIT_AUTHOR_EMAIL: person.EMAIL,
  GIT_COMMITTER_NAME: person.NAME,
  GIT_COMMITTER_EMAIL: person.EMAIL,
};
const git = (...args) =>
  execFileSync("git", ["-C", root, ...args], { encoding: "utf8", env }).trim();
const write = (path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const commit = (path, text) => {
  write(path, text);
  git("add", "--force", path);
  git("commit", "-m", "change");
};
const passMutationTest = () =>
  write(
    ".quality/mutation.json",
    JSON.stringify({ tree: git("rev-parse", "HEAD^{tree}"), problems: [] }),
  );
const recordAudit = () =>
  execFileSync("node", [join(here, "record-audit.mjs"), "Nothing is missing."], { cwd: root, env });
const openPullRequest = () =>
  spawnSync("node", [join(here, "check-pull-request.mjs")], {
    encoding: "utf8",
    env,
    input: JSON.stringify({
      cwd: root,
      tool_name: "Bash",
      tool_input: { command: "gh pr create" },
    }),
  });

git("init", "--quiet");
commit("packages/config/quality/a.txt", "a");
commit(".gitignore", ".quality/\n");
git("branch", "base");

describe("hook before a pull request", () => {
  it("lets a change of documents pass, and stops code until both results belong to it", () => {
    commit("README.md", "a");
    assert.equal(openPullRequest().status, 0);

    commit("a.ts", "1");
    assert.match(openPullRequest().stderr, /test-audit[\s\S]*test:mutation/);
    assert.equal(openPullRequest().status, 2);

    passMutationTest();
    assert.equal(openPullRequest().status, 2);

    recordAudit();
    assert.equal(openPullRequest().status, 0);

    commit("a.ts", "2");
    assert.equal(openPullRequest().status, 2);
  });

  it("stops the command when it cannot check", () => {
    const { status } = spawnSync("node", [join(here, "check-pull-request.mjs")], {
      env,
      input: JSON.stringify({
        cwd: join(root, "missing"),
        tool_name: "mcp__github__create_pull_request",
      }),
    });
    assert.equal(status, 2);
  });
});
