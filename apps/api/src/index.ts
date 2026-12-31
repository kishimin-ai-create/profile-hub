import { configureSync, getConsoleSink, getJsonLinesFormatter, getLogger } from "@logtape/logtape";
import { type AnyD1Database, drizzle } from "drizzle-orm/d1";

import { createApp } from "./app";
import { readSettings } from "./settings";

configureSync({
  sinks: { console: getConsoleSink({ formatter: getJsonLinesFormatter() }) },
  loggers: [
    { category: "api", sinks: ["console"], lowestLevel: "info" },
    // Otherwise the library greets every new instance of the Worker in the log.
    // Stryker disable next-line ArrayDeclaration: a root logger without a sink silences it as well.
    { category: ["logtape", "meta"], sinks: [] },
  ],
});

let app: ReturnType<typeof createApp> | undefined;

export default {
  /** Builds the app with the first request, because only a request brings the environment. */
  fetch: (request: Request, environment: { DB: AnyD1Database }) => {
    app ??= createApp({
      database: drizzle(environment.DB),
      settings: readSettings(environment),
      logger: getLogger("api"),
    });
    return app.fetch(request);
  },
};
