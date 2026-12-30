/** build-criteria-page.mjs <file>: writes the page of the issues on stdin. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { criteriaPage } from "./criteria-page.mjs";
import { readTranslations } from "./translations.mjs";

// The repository is public, so what a stranger writes must not appear as the owner's criteria.
const members = ["OWNER", "MEMBER", "COLLABORATOR"];
const issues = JSON.parse(readFileSync(0, "utf8")).filter(
  ({ pull_request: pullRequest, author_association: author }) =>
    !pullRequest && members.includes(author),
);

const file = process.argv[2];
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, criteriaPage(issues, readTranslations()));
