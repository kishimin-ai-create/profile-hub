import { Hono } from "hono";
import { describeRoute, resolver } from "hono-openapi";
import { z } from "zod";

import { errorSchema } from "../errors/error-response";
import { checkHealth, type HealthRepository } from "../usecases/check-health";

const healthSchema = z.object({ status: z.literal("healthy") }).meta({ ref: "Health" });

/** The health check, which needs no authentication. */
export const healthRoutes = (repository: HealthRepository) =>
  new Hono().get(
    "/",
    describeRoute({
      operationId: "getHealth",
      tags: ["Health"],
      summary: "Whether the API and its database work",
      responses: {
        200: {
          description: "Healthy",
          content: { "application/json": { schema: resolver(healthSchema) } },
        },
        500: {
          description: "Something does not work",
          content: { "application/json": { schema: resolver(errorSchema) } },
        },
      },
    }),
    async (context) => context.json(await checkHealth(repository)),
  );
