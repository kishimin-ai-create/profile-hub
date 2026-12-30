import { criteriaSection, parseCriteria } from "./gherkin.mjs";

const maximumCriteria = 7;

export const countCriteria = (body) => parseCriteria(body).scenarios.length;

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

export const criteriaProblems = (issues) =>
  issues.flatMap((issue) => {
    try {
      return problemsOf(issue);
    } catch (error) {
      return [`Issue #${issue.number} has criteria that are no valid Gherkin. ${error.message}`];
    }
  });

const keysOf = (body) => parseCriteria(body).scenarios.map(({ key }) => key);

/** People read the criteria in Japanese, so each scenario has one translation, and no other. */
export const translationProblems = (issues, translations) =>
  issues.flatMap(({ number, body }) => {
    const originals = keysOf(body);
    const translated = keysOf(translations.get(number));
    return [...new Set([...originals, ...translated])].flatMap((key) => {
      const wanted = originals.filter((each) => each === key).length;
      const found = translated.filter((each) => each === key).length;
      return wanted === found
        ? []
        : [
            `Issue #${number} has "${key}" ${wanted} time(s) in English, but ${found} time(s) in Japanese.`,
          ];
    });
  });
