import { criteriaSection, parseCriteria } from "./gherkin.mjs";

const maximumCriteria = 7;

const isScenario = (line) =>
  /^\s*(Scenario( Outline| Template)?|シナリオ(アウトライン|テンプレート|テンプレ)?):/.test(line);

export const countCriteria = (body) => criteriaSection(body).split("\n").filter(isScenario).length;

const problemsOf = ({ number, body }) => {
  const count = countCriteria(body);
  if (count > maximumCriteria) {
    return [
      `Issue #${number} has ${count} acceptance criteria. Split it into issues of at most ${maximumCriteria}.`,
    ];
  }
  return count === 0 && criteriaSection(body) !== ""
    ? [
        `Issue #${number} lists its acceptance criteria. Write them as Gherkin scenarios, and move what is not behaviour to "## Engineering checks".`,
      ]
    : [];
};

export const criteriaProblems = (issues) => issues.flatMap(problemsOf);

const keysOf = (body) => parseCriteria(body).scenarios.map(({ key }) => key);

/** People read the criteria in Japanese, so each scenario needs a translation, and no other. */
export const translationProblems = (issues, translations) =>
  issues.flatMap(({ number, body }) => {
    const originals = keysOf(body);
    const translated = keysOf(translations.get(number));
    const missing = originals.filter((key) => !translated.includes(key));
    const extra = translated.filter((key) => !originals.includes(key));
    return originals.length === 0
      ? []
      : [
          ...missing.map((key) => `Issue #${number} has no Japanese for "${key}".`),
          ...extra.map(
            (key) => `The Japanese of issue #${number} has "${key}", which the issue has not.`,
          ),
        ];
  });
