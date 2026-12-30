/** Mutates the lines this branch changes, and keeps the result for the commit. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { changedLines, mutationTargets } from "./changes.mjs";
import { survivorsIn, unexplainedIn } from "./gate.mjs";
import { describeRepository, requireCommitted } from "./repository.mjs";

const repository = describeRepository(process.cwd());
requireCommitted(repository);
const { root, git, base, tree, mutationFile } = repository;

const problemsOf = ([workspace, targets]) => {
  const cwd = join(root, workspace);
  if (!existsSync(join(cwd, "stryker.config.json"))) {
    return [`${workspace} has code but no stryker.config.json, so its tests cannot be checked.`];
  }
  const report = join(cwd, "reports", "mutation", "mutation.json");
  rmSync(report, { force: true });
  const { status } = spawnSync("bun", ["run", "stryker", "run", "--mutate", targets.join(",")], {
    cwd,
    stdio: "inherit",
  });
  if (status !== 0 || !existsSync(report)) {
    return [`The mutation test of ${workspace} did not finish.`];
  }
  const paths = [...new Set(targets.map((target) => target.split(":")[0]))];
  return [
    ...survivorsIn(workspace, JSON.parse(readFileSync(report, "utf8"))),
    ...paths.flatMap((path) =>
      unexplainedIn(`${workspace}/${path}`, readFileSync(join(cwd, path), "utf8")),
    ),
  ];
};

const targets = mutationTargets(
  changedLines(git("diff", "--unified=0", "--no-ext-diff", base, "HEAD")),
);
const problems = [...targets].flatMap(problemsOf);

mkdirSync(dirname(mutationFile), { recursive: true });
writeFileSync(mutationFile, JSON.stringify({ tree, problems }, null, 2));
problems.forEach((problem) => console.error(problem));
console.log(`Checked ${targets.size} workspace(s). ${problems.length} problem(s).`);
process.exitCode = problems.length === 0 ? 0 : 1;
