/** Runs the small and medium tests one after another and prints how many there are and how long they take. */
import { spawnSync } from "node:child_process";
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { scenariosIn } from "../limits/gherkin.mjs";
import { countIn, sizesTable } from "./test-sizes.mjs";

const root = join(import.meta.dirname, "../../..");
const reports = mkdtempSync(join(tmpdir(), "profile-hub-sizes-"));

const bun = (file) => ({ args: ["--reporter=junit", `--reporter-outfile=${file}`] });
const vitest = (file) => ({ args: ["--reporter=junit", `--outputFile=${file}`] });
// Node takes its options before the files, which the script already names.
const node = (file) => ({
  env: { NODE_OPTIONS: `--test-reporter=junit --test-reporter-destination=${file}` },
});
const workspaces = {
  "apps/api": bun,
  "apps/public-web": vitest,
  "apps/admin-web": vitest,
  "packages/config": node,
  "packages/utils": bun,
};

const measure = ([workspace, reporter], size) => {
  // Forward slashes, because Node reads a backslash in NODE_OPTIONS as an escape.
  const file = join(reports, `${workspace.replace("/", "-")}-${size}.xml`).replaceAll("\\", "/");
  const { args = [], env } = reporter(file);
  const start = performance.now();
  const { status, stdout, stderr } = spawnSync(
    "bun",
    ["run", `test:${size.toLowerCase()}`, ...args],
    { cwd: join(root, workspace), encoding: "utf8", env: { ...process.env, ...env } },
  );
  const seconds = (performance.now() - start) / 1000;
  if (status !== 0) {
    throw new Error(`The ${size} tests of ${workspace} failed.\n${stdout}\n${stderr}`);
  }
  // Bun writes no report when there is no test.
  return {
    workspace,
    size,
    count: existsSync(file) ? countIn(readFileSync(file, "utf8")) : 0,
    seconds,
  };
};

const features = join(root, "acceptance", "features");
const scenarios = existsSync(features)
  ? globSync("**/*.feature", { cwd: features }).flatMap((path) =>
      scenariosIn(readFileSync(join(features, path), "utf8")),
    )
  : [];

try {
  const rows = ["Small", "Medium"].flatMap((size) =>
    Object.entries(workspaces).map((each) => measure(each, size)),
  );
  console.log(
    sizesTable([
      ...rows,
      { workspace: "acceptance", size: "Large", count: scenarios.length, seconds: undefined },
    ]),
  );
} finally {
  rmSync(reports, { recursive: true, force: true });
}
