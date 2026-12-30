/** record-audit.mjs "<what the audit found>": notes that the tests of this content were audited. */
import { auditTrailer } from "./gate.mjs";
import { describeRepository, requireCommitted } from "./repository.mjs";

const finding = process.argv.slice(2).join(" ").trim();
if (finding === "") {
  throw new Error("Say in one or two sentences what the audit found and changed.");
}
const repository = describeRepository(process.cwd());
requireCommitted(repository);
repository.git(
  "commit",
  "--allow-empty",
  "-m",
  "test: record the test audit",
  "-m",
  finding,
  "-m",
  `${auditTrailer}: ${repository.tree}`,
);
console.log(`Recorded the audit of ${repository.tree}.`);
