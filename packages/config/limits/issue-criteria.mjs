const maximumCriteria = 7;

const isScenario = (line) =>
  /^\s*(Scenario( Outline| Template)?|シナリオ(アウトライン|テンプレート|テンプレ)?):/.test(line);

export const criteriaSection = (body) => {
  const lines = (body ?? "").split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{2,3} +acceptance criteria\s*$/i.test(line));
  if (start === -1) {
    return "";
  }
  const level = lines[start].indexOf(" ");
  const section = lines.slice(start + 1);
  const isNextSection = (line) => /^#+ /.test(line) && line.indexOf(" ") <= level;
  // `# language: ja` inside the code block looks like a heading.
  const fences = (index) => section.slice(0, index).filter((line) => /^\s*```/.test(line)).length;
  const end = section.findIndex((line, index) => isNextSection(line) && fences(index) % 2 === 0);
  return section
    .slice(0, end === -1 ? undefined : end)
    .join("\n")
    .trim();
};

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
