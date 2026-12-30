import { execFileSync } from "node:child_process";

import { readTranslations } from "../acceptance-review/translations.mjs";
import { agreementProblems } from "./agreed-tests.mjs";
import { criteriaGherkin } from "./gherkin.mjs";
import { criteriaProblems, translationProblems } from "./issue-criteria.mjs";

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

const agreementOf = () =>
  agreementProblems(
    issues.map(({ number, body }) => ({ name: `Issue #${number}`, text: criteriaGherkin(body) })),
  );
// What cannot be read cannot be compared either.
const unreadable = criteriaProblems(issues);
const problems =
  unreadable.length > 0
    ? unreadable
    : [...translationProblems(issues, readTranslations()), ...agreementOf()];
problems.forEach((problem) => console.error(problem));
console.log(`Checked ${issues.length} issue(s) that this pull request closes.`);
process.exitCode = problems.length === 0 ? 0 : 1;
