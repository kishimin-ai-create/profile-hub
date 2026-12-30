import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createsPullRequest, directoryOf } from "./pull-request-command.mjs";

const bash = (command) => createsPullRequest({ tool_name: "Bash", tool_input: { command } });

describe("commands that open a pull request", () => {
  it("knows the command of gh, wherever it stands", () => {
    assert.equal(bash("gh pr create --fill"), true);
    assert.equal(bash("cd app && git push; gh  pr  create -R o/r"), true);
    assert.equal(bash("gh -R o/r pr create"), true);
  });

  it("knows the REST call that does the same", () => {
    assert.equal(bash("gh api repos/o/r/pulls -f title=a -f head=b"), true);
    assert.equal(bash("gh api --method POST /repos/o/r/pulls --input body.json"), true);
    assert.equal(bash("gh api -X POST repos/o/r/pulls"), true);
    assert.equal(bash("curl -X POST https://api.github.com/repos/o/r/pulls -d @a.json"), true);
  });

  it("lets everything else pass", () => {
    assert.equal(bash("gh pr list"), false);
    assert.equal(bash("gh api repos/o/r/pulls"), false);
    assert.equal(bash("gh api repos/o/r/pulls/3/comments -f body=a"), false);
    assert.equal(bash("bun run test"), false);
  });

  it("lets commands pass that only mention one", () => {
    assert.equal(bash('git commit -m "fix gh pr create hook"'), false);
    assert.equal(bash("echo 'run gh pr create; gh pr create'"), false);
    assert.equal(bash("echo 'as in $(gh pr create)'"), false);
    assert.equal(bash('echo "first; gh pr create"'), false);
    assert.equal(bash("grep -rn gh pr create docs"), false);
    assert.equal(bash('git commit -m "gh api repos/o/r/pulls -f title=a"'), false);
  });

  it("still knows it behind a variable, in a substitution and with quoted arguments", () => {
    assert.equal(bash('GH_TOKEN=a gh pr create --title "a; b"'), true);
    assert.equal(bash('url="$(gh pr create --fill)"'), true);
    assert.equal(bash('gh api "repos/o/r/pulls" -f title="a b"'), true);
  });

  it("knows the tool of the GitHub server", () => {
    assert.equal(createsPullRequest({ tool_name: "mcp__github__create_pull_request" }), true);
    assert.equal(createsPullRequest({ tool_name: "mcp__github__get_me" }), false);
  });
});

describe("directory of the command", () => {
  const of = (command) => directoryOf({ cwd: "/work", tool_input: { command } });

  it("is the one the command changes to, or that of the session", () => {
    assert.equal(of("gh pr create"), "/work");
    assert.equal(of('cd "/work/my app" && gh pr create'), "/work/my app");
    assert.equal(of("git push && cd  /a && gh pr create"), "/a");
    assert.equal(of("cd /a; cd /b; gh pr create"), "/b");
    assert.equal(directoryOf({ cwd: "/work" }), "/work");
  });
});
