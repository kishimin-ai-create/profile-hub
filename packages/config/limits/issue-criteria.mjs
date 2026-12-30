const maximumCriteria = 7;

const isCriterion = (line) => /^\s*[-*] \[[ x]\] /i.test(line) || /^([-*]|\d+\.) /.test(line);

export const countCriteria = (body) => {
  const lines = (body ?? "").split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{2,3} +acceptance criteria\s*$/i.test(line));
  if (start === -1) {
    return 0;
  }
  const level = lines[start].indexOf(" ");
  const section = lines.slice(start + 1);
  const end = section.findIndex((line) => {
    const heading = /^(#+) /.exec(line);
    return heading !== null && heading[1].length <= level;
  });
  return section.slice(0, end === -1 ? undefined : end).filter(isCriterion).length;
};

export const criteriaProblems = (issues) =>
  issues
    .map(({ number, body }) => ({ number, count: countCriteria(body) }))
    .filter(({ count }) => count > maximumCriteria)
    .map(
      ({ number, count }) =>
        `Issue #${number} has ${count} acceptance criteria. Split it into issues of at most ${maximumCriteria}.`,
    );
