import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { readTranslations } from "../acceptance-review/translations.mjs";
import { acceptanceProblems } from "./acceptance-size.mjs";
import { agreedTests, agreementProblems } from "./agreed-tests.mjs";
import { parseCriteria } from "./gherkin.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const root = git("rev-parse", "--show-toplevel");

const files = git("-C", root, "ls-files", "-z", "acceptance")
  .split("\0")
  .filter(Boolean)
  .map((path) => ({ path, text: readFileSync(join(root, path), "utf8") }));
const sizes = files.map(({ path, text }) => ({ path, lines: text.split("\n").length - 1 }));
const features = files
  .filter(({ path }) => path.endsWith(".feature"))
  .map(({ path, text }) => ({ name: path, text }));

// The Japanese words differ, so only the names and the number of steps can be compared.
const stepsOf = (scenarios) => scenarios.map(({ key, steps }) => `${key}: ${steps.length}`).sort();
const japanese = [...readTranslations().values()].flatMap((text) => parseCriteria(text).scenarios);
const isTranslated = stepsOf(japanese).join("\n") === stepsOf(agreedTests).join("\n");

const problems = [
  ...acceptanceProblems(sizes),
  ...agreementProblems(features),
  ...(isTranslated
    ? []
    : [
        "docs/acceptance-criteria/ja/ must hold the acceptance tests the owner agreed on, and no other.",
      ]),
];
problems.forEach((problem) => console.error(problem));
process.exitCode = problems.length === 0 ? 0 : 1;
