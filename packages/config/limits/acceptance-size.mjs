// Locked before acceptance tests were written in Gherkin. Nothing may be added.
const lockedTests = ["acceptance/issue-3-frontend-lint-baseline.medium.test.ts"];

const isPlainTest = ({ path }) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(path);
const isGherkin = ({ path }) => /^acceptance\/(features\/.+\.feature|steps\/.+)$/.test(path);
const linesOf = (files) => files.reduce((sum, { lines }) => sum + lines, 0);

export const acceptanceProblems = (files) => {
  const plain = files
    .filter((file) => isPlainTest(file) && !lockedTests.includes(file.path))
    .map(
      ({ path }) => `${path} is not Gherkin. Write it as acceptance/features/*.feature with steps.`,
    );

  const tests = linesOf(files.filter(isGherkin));
  const support = linesOf(files.filter((file) => !isGherkin(file) && !isPlainTest(file)));
  const size =
    support > tests
      ? [
          `acceptance/ has ${support} lines of support code for ${tests} lines of features and steps. Support code must not outgrow them.`,
        ]
      : [];
  return [...plain, ...size];
};
