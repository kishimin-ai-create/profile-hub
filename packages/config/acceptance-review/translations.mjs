import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { parseCriteria } from "../limits/gherkin.mjs";

const directory = join(import.meta.dirname, "..", "..", "..", "docs", "acceptance-criteria", "ja");

/** The Japanese of the criteria by issue number. Issues themselves are in English only. */
export const readTranslations = () =>
  new Map(
    (existsSync(directory) ? readdirSync(directory) : [])
      .filter((name) => /^\d+\.md$/.test(name))
      .map((name) => [Number.parseInt(name, 10), readFileSync(join(directory, name), "utf8")])
      .sort(([one], [other]) => one - other),
  );

export const translatedScenarios = (translations) =>
  new Map(
    [...translations.values()]
      .flatMap((text) => parseCriteria(text).scenarios)
      .map((scenario) => [scenario.key, scenario]),
  );
