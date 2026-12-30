import { execFileSync } from "node:child_process";

import { criteriaProblems } from "./issue-criteria.mjs";

const gh = (...args) => JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));

const { closingIssuesReferences } = gh(
  "pr",
  "view",
  process.argv[2],
  "--json",
  "closingIssuesReferences",
);
const issues = closingIssuesReferences.map(({ url }) =>
  gh("issue", "view", url, "--json", "number,body"),
);

const problems = criteriaProblems(issues);
problems.forEach((problem) => console.error(problem));
console.log(`Checked ${issues.length} issue(s) that this pull request closes.`);
process.exitCode = problems.length === 0 ? 0 : 1;
