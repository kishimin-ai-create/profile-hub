import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { hasCode } from "./changes.mjs";
import { auditProblems, mutationProblems } from "./gate.mjs";

export const gitIn =
  (directory) =>
  (...args) =>
    execFileSync("git", ["-C", directory, ...args], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }).trim();

/** What a pull request from here would contain. */
export const describeRepository = (directory) => {
  const root = gitIn(directory)("rev-parse", "--show-toplevel");
  const git = gitIn(root);
  const base = git("merge-base", process.env.BASE_REF ?? "origin/main", "HEAD");
  return {
    root,
    git,
    base,
    tree: git("rev-parse", "HEAD^{tree}"),
    paths: git("diff", "--name-only", base, "HEAD").split("\n"),
    mutationFile: join(root, ".quality", "mutation.json"),
  };
};

/** Results belong to a commit, so there must be nothing that is not in it. */
export const requireCommitted = ({ git }) => {
  if (git("status", "--porcelain") !== "") {
    throw new Error("Commit the changes first. The result has to belong to a commit.");
  }
};

export const auditProblemsOf = ({ git, base, tree, paths }) =>
  hasCode(paths)
    ? auditProblems(git("log", "--format=%B%x00", `${base}..HEAD`).split("\0"), tree)
    : [];

export const mutationProblemsOf = ({ mutationFile, tree, paths }) => {
  const result = existsSync(mutationFile)
    ? JSON.parse(readFileSync(mutationFile, "utf8"))
    : undefined;
  return hasCode(paths) ? mutationProblems(result, tree) : [];
};
