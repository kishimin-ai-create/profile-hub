import { XMLParser } from "fast-xml-parser";

export const sizes = ["Small", "Medium", "Large"];

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
/** How many test cases stand in a part of a parsed report. */
const casesIn = (part) =>
  typeof part === "object"
    ? sum(
        Object.entries(part).map(([name, value]) => {
          const all = [value].flat();
          return name === "testcase" ? all.length : sum(all.map(casesIn));
        }),
      )
    : 0;

/** How many tests ran, from the JUnit report that Node, Bun and Vitest can all write. */
export const countIn = (report) => casesIn(new XMLParser().parse(report));

const timeOf = (rows) =>
  rows.some(({ seconds }) => seconds === undefined)
    ? "—"
    : `${sum(rows.map(({ seconds }) => seconds)).toFixed(1)} s`;

const isUpsideDown = (counts) => counts.some((count, index) => count > counts[index - 1]);

/** The test pyramid as numbers: many small tests, few large ones. */
export const sizesTable = (rows) => {
  const bySize = sizes.map((size) => rows.filter((row) => row.size === size));
  const counts = bySize.map((group) => sum(group.map(({ count }) => count)));
  const all = sum(counts);
  const share = (count) => `${all === 0 ? 0 : Math.round((count / all) * 100)}%`;
  return [
    "## Test sizes",
    "",
    "| Size | Tests | Share | Time |",
    "| --- | --- | --- | --- |",
    ...sizes.map(
      (size, index) =>
        `| ${size} | ${counts[index]} | ${share(counts[index])} | ${timeOf(bySize[index])} |`,
    ),
    "",
    ...(isUpsideDown(counts)
      ? ["The pyramid is upside down: a larger size has more tests than a smaller one.", ""]
      : []),
    "| Workspace | Size | Tests | Time |",
    "| --- | --- | --- | --- |",
    ...rows.map((row) => `| ${row.workspace} | ${row.size} | ${row.count} | ${timeOf([row])} |`),
    "",
    "The time includes the start of the runner. `—` means that it runs in another workflow.",
  ].join("\n");
};
