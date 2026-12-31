/** bun run admin:create <email address> [--remote]: registers the administrator in D1. */
import { spawnSync } from "node:child_process";

import password from "@inquirer/password";

import { administratorStatement } from "../src/infrastructures/db/administrator-statement";

const [email = "", target = "--local"] = process.argv.slice(2);
const secret = await password({
  message: "Password",
  validate: (value) => value !== "" || "Enter a password.",
});
const statement = await administratorStatement(email, secret);
const { status } = spawnSync(
  "wrangler",
  ["d1", "execute", "profile-hub", target, "--command", statement],
  { stdio: "inherit" },
);
process.exitCode = status ?? 1;
