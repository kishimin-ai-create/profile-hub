import { type DrizzleD1Database } from "drizzle-orm/d1";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { openAPIRouteHandler } from "hono-openapi";

import { type ApplicationEnvironment } from "./environment";
import { answerErrors } from "./errors/error-response";
import { createAuthenticationRepository } from "./infrastructures/db/authentication-repository";
import { createFavouriteRepository } from "./infrastructures/db/favourite-repository";
import { createHealthRepository } from "./infrastructures/db/health-repository";
import { createLinkRepository } from "./infrastructures/db/link-repository";
import { createPortfolioRepository } from "./infrastructures/db/portfolio-repository";
import { createProfileRepository } from "./infrastructures/db/profile-repository";
import { createSkillRepository } from "./infrastructures/db/skill-repository";
import { allowOrigins } from "./middleware/allow-origins";
import { logRequests, type RequestLogger } from "./middleware/log-requests";
import { createSessionCookie } from "./middleware/session-cookie";
import { requireAdministrator, sessionRoutes, signInRoutes } from "./routes/authentication";
import { adminFavouriteRoutes, publicFavouriteRoutes } from "./routes/favourites";
import { healthRoutes } from "./routes/health";
import { adminPortfolioRoutes, publicPortfolioRoutes } from "./routes/portfolio";
import {
  adminLinkRoutes,
  adminProfileRoutes,
  adminSkillRoutes,
  publicProfileRoutes,
} from "./routes/profile";
import { type Settings } from "./settings";

type Dependencies = Readonly<{
  database: DrizzleD1Database;
  settings: Settings;
  logger: RequestLogger;
}>;

/** Puts the API together. Public routes go under `/api/public`, those of the admin under `/api/admin`. */
export const createApp = ({ database, settings, logger }: Dependencies) => {
  const app = new Hono<ApplicationEnvironment>();
  answerErrors(app, logger);
  app.use(logRequests(logger));
  app.use(secureHeaders());
  app.use(allowOrigins(settings.allowedOrigins));
  app.use(cors({ origin: [...settings.allowedOrigins] }));

  app.route("/api/health", healthRoutes(createHealthRepository(database)));

  const portfolio = createPortfolioRepository(database);
  const favourites = createFavouriteRepository(database);
  const person = {
    profile: createProfileRepository(database),
    skills: createSkillRepository(database),
    links: createLinkRepository(database),
  };
  app.route("/api/public/portfolio", publicPortfolioRoutes(portfolio));
  app.route("/api/public/favourites", publicFavouriteRoutes(favourites));
  app.route("/api/public/profile", publicProfileRoutes(person));

  const authentication = {
    repository: createAuthenticationRepository(database),
    cookie: createSessionCookie(settings),
  };
  // Signing in stands before the guard, and everything else of the admin space behind it.
  app.route("/api/admin/auth", signInRoutes(authentication));
  app.use("/api/admin/*", requireAdministrator(authentication));
  app.route("/api/admin/auth", sessionRoutes(authentication));
  app.route("/api/admin/portfolio", adminPortfolioRoutes(portfolio));
  app.route("/api/admin/favourites", adminFavouriteRoutes(favourites));
  app.route("/api/admin/profile", adminProfileRoutes(person.profile));
  app.route("/api/admin/skills", adminSkillRoutes(person.skills));
  app.route("/api/admin/links", adminLinkRoutes(person.links));

  app.get(
    "/openapi.json",
    openAPIRouteHandler(app, {
      documentation: { info: { title: "profile-hub API", version: "1.0.0" } },
    }),
  );
  return app;
};
