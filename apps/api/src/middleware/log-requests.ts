import { createMiddleware } from "hono/factory";

type Log = (message: string, properties: Record<string, unknown>) => void;

export type RequestLogger = Readonly<{ info: Log; error: Log }>;

/** Logs each request without its query, headers and body, which may hold secrets. */
export const logRequests = (logger: RequestLogger) =>
  createMiddleware(async (context, next) => {
    const start = Date.now();
    await next();
    logger.info("Request", {
      method: context.req.method,
      path: context.req.path,
      status: context.res.status,
      milliseconds: Date.now() - start,
    });
  });
