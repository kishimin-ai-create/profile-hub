import { describe, expect, test } from "bun:test";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { createApp } from "./app";

const publicWeb = "https://public.example.com";
const adminWeb = "https://admin.example.com";

const appWith = (run: () => Promise<unknown>) => {
  const logs: { message: string; properties: Record<string, unknown> }[] = [];
  const log = (message: string, properties: Record<string, unknown>) =>
    void logs.push({ message, properties });
  const app = createApp({
    database: { run } as unknown as DrizzleD1Database,
    settings: {
      jwtSecret: "invented",
      allowedOrigins: [publicWeb, adminWeb],
      isAdminWebSecure: true,
    },
    logger: { info: log, error: log },
  });
  return { app, logs };
};
const answers = (schema: string) => ({
  content: { "application/json": { schema: { $ref: `#/components/schemas/${schema}` } } },
});
const works = () => Promise.resolve();

describe("the API", () => {
  test("answers an unknown address with a not-found error", async () => {
    const response = await appWith(works).app.request("/api/public/nowhere");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "not_found", message: "This address does not exist.", fields: [] },
    });
  });

  test("reveals nothing internal when something unexpected fails", async () => {
    const { app } = appWith(() => Promise.reject(new Error("table users is locked")));

    const response = await app.request("/api/health");

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: { code: "unexpected", message: "Something went wrong.", fields: [] },
    });
  });

  test("logs where an unexpected failure happened, but not its message", async () => {
    const { app, logs } = appWith(() => Promise.reject(new TypeError("params: invented-hash")));

    await app.request("/api/health");

    expect(logs[0]).toEqual({
      message: "Unexpected failure",
      properties: {
        name: "TypeError",
        frames: expect.arrayContaining([expect.stringMatching(/^ +at /)]),
      },
    });
    expect(JSON.stringify(logs)).not.toContain("invented-hash");
  });

  test("logs a request without its query and headers", async () => {
    const { app, logs } = appWith(works);

    await app.request("/api/health?token=invented-token", {
      headers: { Authorization: "Bearer invented-token" },
    });

    expect(logs).toEqual([
      {
        message: "Request",
        properties: {
          method: "GET",
          path: "/api/health",
          status: 200,
          milliseconds: expect.any(Number),
        },
      },
    ]);
  });

  test("measures how long a request took", async () => {
    const { app, logs } = appWith(() => Bun.sleep(20));

    await app.request("/api/health");

    expect(Number(logs[0]?.properties["milliseconds"])).toBeWithin(10, 5000);
  });

  test("sends security headers", async () => {
    const response = await appWith(works).app.request("/api/health");

    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  test("describes itself as OpenAPI", async () => {
    const response = await appWith(works).app.request("/openapi.json");

    expect(await response.json()).toMatchObject({
      openapi: expect.stringMatching(/^3\./),
      info: { title: "profile-hub API" },
      paths: {
        "/api/health": {
          get: {
            operationId: "getHealth",
            tags: ["Health"],
            responses: { 200: answers("Health"), 500: answers("Error") },
          },
        },
      },
      components: {
        schemas: {
          Health: { required: ["status"], properties: { status: { const: "healthy" } } },
          Error: {
            properties: {
              error: {
                required: ["code", "message", "fields"],
                properties: {
                  code: { enum: expect.arrayContaining(["invalid_input", "unexpected"]) },
                  fields: { items: { required: ["field", "reason"] } },
                },
              },
            },
          },
        },
      },
    });
  });
});

describe("a call from a page", () => {
  test.each([publicWeb, adminWeb])("is answered for %s", async (origin) => {
    const response = await appWith(works).app.request("/api/health", {
      headers: { Origin: origin },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  });

  test.each(["GET", "OPTIONS"])("of another site is refused for %s", async (method) => {
    const response = await appWith(works).app.request("/api/health", {
      method,
      headers: { Origin: "https://other.example.com" },
    });

    expect(response.status).toBe(403);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(await response.json()).toMatchObject({ error: { code: "forbidden" } });
  });
});
