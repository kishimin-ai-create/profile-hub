/** Runs the small and medium tests one after another and prints how many there are and how long they take. */
import { spawnSync } from "node:child_process";
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { scenariosIn } from "../limits/gherkin.mjs";
import { countIn, sizesTable } from "./test-sizes.mjs";

const root = join(import.meta.dirname, "../../..");
const workspaces = [
  "apps/api",
  "apps/public-web",
  "apps/admin-web",
  "packages/config",
  "packages/utils",
];

const measure = (workspace, size) => {
  const start = performance.now();
  const { status, stdout, stderr } = spawnSync("bun", ["run", `test:${size.toLowerCase()}`], {
    cwd: join(root, workspace),
    encoding: "utf8",
  });
  if (status !== 0) {
    throw new Error(`The ${size} tests of ${workspace} failed.\n${stdout}\n${stderr}`);
  }
  const count = countIn(`${stdout}\n${stderr}`);
  return { workspace, size, count, seconds: (performance.now() - start) / 1000 };
};

const features = join(root, "acceptance", "features");
const scenarios = existsSync(features)
  ? globSync("**/*.feature", { cwd: features }).flatMap((path) =>
      scenariosIn(readFileSync(join(features, path), "utf8")),
    )
  : [];

console.log(
  sizesTable([
    ...["Small", "Medium"].flatMap((size) => workspaces.map((each) => measure(each, size))),
    { workspace: "acceptance", size: "Large", count: scenarios.length, seconds: undefined },
  ]),
);
