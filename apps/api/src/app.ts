import { type DrizzleD1Database } from "drizzle-orm/d1";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { openAPIRouteHandler } from "hono-openapi";

import { answerErrors } from "./errors/error-response";
import { createHealthRepository } from "./infrastructures/db/health-repository";
import { allowOrigins } from "./middleware/allow-origins";
import { logRequests, type RequestLogger } from "./middleware/log-requests";
import { healthRoutes } from "./routes/health";
import { type Settings } from "./settings";

type Dependencies = Readonly<{
  database: DrizzleD1Database;
  settings: Settings;
  logger: RequestLogger;
}>;

/** Puts the API together. Public routes go under `/api/public`, those of the admin under `/api/admin`. */
export const createApp = ({ database, settings, logger }: Dependencies) => {
  const app = new Hono();
  answerErrors(app, logger);
  app.use(logRequests(logger));
  app.use(secureHeaders());
  app.use(allowOrigins(settings.allowedOrigins));
  app.use(cors({ origin: [...settings.allowedOrigins] }));

  app.route("/api/health", healthRoutes(createHealthRepository(database)));
  app.get(
    "/openapi.json",
    openAPIRouteHandler(app, {
      documentation: { info: { title: "profile-hub API", version: "1.0.0" } },
    }),
  );
  return app;
};
