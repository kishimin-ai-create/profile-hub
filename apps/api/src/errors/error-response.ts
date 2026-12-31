import { type Env, type Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import { type RequestLogger } from "../middleware/log-requests";
import { ApplicationError, type ErrorCode } from "./application-error";

const statuses = {
  invalid_input: 400,
  sign_in_failed: 401,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  too_many_attempts: 429,
} as const satisfies Record<ErrorCode, number>;

/** The one shape of every error of this API. */
export const errorSchema = z
  .object({
    error: z.object({
      code: z.enum([...Object.keys(statuses), "unexpected"]),
      message: z.string(),
      fields: z.array(z.object({ field: z.string(), reason: z.string() })),
    }),
  })
  .meta({ ref: "Error" });

const toBody = ({ code, message, fields }: ApplicationError): z.infer<typeof errorSchema> => ({
  error: { code, message, fields: [...fields] },
});

const unexpected: z.infer<typeof errorSchema> = {
  error: { code: "unexpected", message: "Something went wrong.", fields: [] },
};

// Hono throws an HTTPException for a body that is no JSON at all, and nothing else here does.
const toApplicationError = (error: Error) =>
  error instanceof HTTPException
    ? new ApplicationError("invalid_input", "The body is invalid.")
    : error;

// The message stays out: that of a failed query contains the values, such as a password hash.
const framesOf = ({ stack = "" }: Error) =>
  stack.split("\n").filter((line) => line.startsWith("    at "));

/** Answers every failure of the app in the shared shape. */
export const answerErrors = <Environment extends Env>(
  app: Hono<Environment>,
  logger: RequestLogger,
) => {
  app.notFound((context) =>
    context.json(toBody(new ApplicationError("not_found", "This address does not exist.")), 404),
  );
  app.onError((thrown, context) => {
    const error = toApplicationError(thrown);
    if (error instanceof ApplicationError) {
      return context.json(toBody(error), statuses[error.code]);
    }
    logger.error("Unexpected failure", { name: error.name, frames: framesOf(error) });
    return context.json(unexpected, 500);
  });
};
