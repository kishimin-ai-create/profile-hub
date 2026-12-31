import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import { z } from "zod";

import { checkHealth, type HealthRepository } from "../usecases/check-health";
import { answer, failure } from "./answers";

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
        200: answer("Healthy", healthSchema),
        500: failure("Something does not work"),
      },
    }),
    async (context) => context.json(await checkHealth(repository)),
  );
