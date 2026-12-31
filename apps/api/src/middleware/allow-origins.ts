import { createMiddleware } from "hono/factory";

import { ApplicationError } from "../errors/application-error";

/** Refuses a call from a page of another site. CORS alone would still carry it out. */
export const allowOrigins = (origins: readonly string[]) =>
  createMiddleware(async (context, next) => {
    const origin = context.req.header("Origin");
    if (origin !== undefined && !origins.includes(origin)) {
      throw new ApplicationError("forbidden", "This site may not use the API.");
    }
    await next();
  });
