import { resolver } from "hono-openapi";
import { type z } from "zod";

import { errorSchema } from "../errors/error-response";

/** Describes an answer with content for the OpenAPI document. */
export const answer = (description: string, schema: z.ZodType) => ({
  description,
  content: { "application/json": { schema: resolver(schema) } },
});

/** Describes an answer in the shared shape of errors. */
export const failure = (description: string) => answer(description, errorSchema);

export const unauthenticated = { 401: failure("Not signed in") };
export const invalidInput = { 400: failure("The input is invalid") };
export const notFound = { 404: failure("The entry does not exist") };
