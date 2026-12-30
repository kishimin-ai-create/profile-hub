/** build-criteria-page.mjs <file>: writes the page of the issues on stdin. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { criteriaPage, trustedIssues } from "./criteria-page.mjs";
import { readTranslations } from "./translations.mjs";

const translations = readTranslations();
const issues = trustedIssues(JSON.parse(readFileSync(0, "utf8")), translations);
// An empty page would replace a good one without anyone noticing.
if (issues.length === 0) {
  throw new Error("No issue may appear on the page.");
}

const file = process.argv[2];
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, criteriaPage(issues, translations));
