import { auditProblemsOf, describeRepository } from "./repository.mjs";

const problems = auditProblemsOf(describeRepository(process.cwd()));
problems.forEach((problem) => console.error(problem));
process.exitCode = problems.length === 0 ? 0 : 1;
