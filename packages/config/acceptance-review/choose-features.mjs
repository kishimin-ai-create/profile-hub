/** Reads the changed files, one on each line, and prints the features to show. */
import { execFileSync } from "node:child_process";
import { text } from "node:stream/consumers";

import { featuresToShow } from "./recording-gate.mjs";

const linesOf = (output) => output.split("\n").filter(Boolean);
const tracked = execFileSync("git", ["ls-files", "acceptance/features/*.feature"], {
  encoding: "utf8",
});
console.log(featuresToShow(linesOf(await text(process.stdin)), linesOf(tracked)).join("\n"));
