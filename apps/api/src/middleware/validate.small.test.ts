import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { z } from "zod";

import { answerErrors } from "../errors/error-response";
import { validate } from "./validate";

const schema = z.object({ name: z.string("Enter a name"), tags: z.array(z.string("Enter text")) });

const send = (body: string) => {
  const app = new Hono();
  answerErrors(app, { info: () => undefined, error: () => undefined });
  app.post("/", validate("json", schema), (context) => context.json(context.req.valid("json")));
  return app.request("/", {
    method: "POST",
    body,
    headers: { "Content-Type": "application/json" },
  });
};

describe("validate", () => {
  test("names each invalid field and the reason", async () => {
    const response = await send(JSON.stringify({ tags: ["a", 1] }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "invalid_input",
        message: "The input is invalid.",
        fields: [
          { field: "name", reason: "Enter a name" },
          { field: "tags.1", reason: "Enter text" },
        ],
      },
    });
  });

  test("leaves the field empty when the whole body is wrong", async () => {
    const response = await send("[]");

    expect(await response.json()).toMatchObject({
      error: { fields: [{ field: "", reason: expect.any(String) }] },
    });
  });

  test("answers a body that is no JSON in the same shape", async () => {
    const response = await send("{");

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "invalid_input", message: "The body is invalid.", fields: [] },
    });
  });

  test("hands valid input on", async () => {
    const response = await send(JSON.stringify({ name: "A", tags: [] }));

    expect(await response.json()).toEqual({ name: "A", tags: [] });
  });
});
