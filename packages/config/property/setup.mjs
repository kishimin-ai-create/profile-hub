import * as fc from "fast-check";

import { settingsFrom } from "./settings.mjs";

fc.configureGlobal(settingsFrom(process.env));

// Bun and Vitest give up after five seconds, without the example that fast-check has found. The
// nightly workflow asks for more runs than fit, so there it only stops looking.
fc.installGlobalPlugin(
  fc.interruptAfterTimeLimit(4000, { failOnInterrupt: process.env.PROPERTY_RUNS === undefined }),
);
