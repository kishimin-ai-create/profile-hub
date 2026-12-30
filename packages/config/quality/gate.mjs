/** The audit is an empty commit that names the content it looked at. */
export const auditTrailer = "Test-Audit";

export const auditProblems = (messages, tree) =>
  messages.some((message) => message.split(/\r?\n/).includes(`${auditTrailer}: ${tree}`))
    ? []
    : [
        'Nobody has audited the tests of this content. Run the test-audit skill, commit what it changes, then run `bun run audit:record "<what it found>"`.',
      ];

export const mutationProblems = (result, tree) =>
  result?.tree === tree
    ? result.problems
    : ["The mutation test has not run on this content. Commit, then run `bun run test:mutation`."];

/** Mutants that no test noticed. */
export const survivorsIn = (workspace, { files }) =>
  Object.entries(files).flatMap(([path, { mutants }]) =>
    mutants
      .filter(({ status }) => ["Survived", "NoCoverage"].includes(status))
      .map(
        ({ location, mutatorName, replacement }) =>
          `${workspace}/${path}:${location.start.line} no test noticed ${mutatorName}: ${replacement}`,
      ),
  );

const leavesOut = /\/[/*]\s*Stryker disable/;
const explained = /\/\/ Stryker disable next-line [\w,]+: \S/;

/** A mutant may be left out only when nobody could notice it, and the code has to say why. */
export const unexplainedIn = (path, text) =>
  text
    .split("\n")
    .flatMap((line, index) =>
      leavesOut.test(line) && !explained.test(line)
        ? [`${path}:${index + 1} leaves out mutants. Name one line, the mutator and the reason.`]
        : [],
    );
