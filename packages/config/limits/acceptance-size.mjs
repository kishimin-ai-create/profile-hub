const isTest = ({ path }) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(path);
const linesOf = (files) => files.reduce((sum, { lines }) => sum + lines, 0);

export const acceptanceProblems = (files) => {
  const tests = linesOf(files.filter(isTest));
  const support = linesOf(files.filter((file) => !isTest(file)));
  return support > tests
    ? [
        `acceptance/ has ${support} lines of support code for ${tests} lines of tests. Support code must not outgrow the tests.`,
      ]
    : [];
};
