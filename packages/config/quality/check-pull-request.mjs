/** Hook of Claude Code before a command. Exit code 2 stops it and shows Claude the reason. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { createsPullRequest, directoryOf } from "./pull-request-command.mjs";
import { auditProblemsOf, describeRepository, mutationProblemsOf } from "./repository.mjs";

const problemsFor = (call) => {
  // Git Bash writes C:/a as /c/a, which Node does not understand.
  const directory = directoryOf(call).replace(/^\/([a-z])\//i, "$1:/");
  const repository = describeRepository(directory);
  return existsSync(join(repository.root, "packages/config/quality"))
    ? [...auditProblemsOf(repository), ...mutationProblemsOf(repository)]
    : [];
};

const call = JSON.parse(readFileSync(0, "utf8"));
if (createsPullRequest(call)) {
  try {
    const problems = problemsFor(call);
    problems.forEach((problem) => console.error(problem));
    process.exitCode = problems.length === 0 ? 0 : 2;
  } catch (error) {
    console.error(`The pull request was not checked: ${error.message}`);
    process.exitCode = 2;
  }
}
