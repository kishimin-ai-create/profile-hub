import { getDotPath } from "@standard-schema/utils";
import { type ValidationTargets } from "hono";
import { validator } from "hono-openapi";
import { type z } from "zod";

import { ApplicationError } from "../errors/application-error";

/** Checks one part of a request and names every field that is wrong. */
export const validate = <Schema extends z.ZodType, Target extends keyof ValidationTargets>(
  target: Target,
  schema: Schema,
) =>
  validator(target, schema, (result) => {
    if (!result.success) {
      const fields = result.error.map((issue) => ({
        field: getDotPath(issue) ?? "",
        reason: issue.message,
      }));
      throw new ApplicationError("invalid_input", "The input is invalid.", fields);
    }
  });
