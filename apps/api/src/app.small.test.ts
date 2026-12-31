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
const works = () => Promise.resolve();

type Schema = { $ref?: string; items?: { $ref: string } };
type Answer = { description: string; content?: Record<string, { schema: Schema }> };
type Operation = { operationId: string; tags: string[]; responses: Record<string, Answer> };
type Document = { paths: Record<string, Record<string, Operation>> };

/** The name of the schema of an answer, with `[]` for a list. */
const schemaOf = ({ description, content }: Answer) => {
  const { $ref, items } = content?.["application/json"]?.schema ?? {};
  const name = $ref ?? items?.$ref.concat("[]") ?? description;
  return name.replace("#/components/schemas/", "");
};

/** The document, and for each route its name, its tags and the schema of each answer. */
const describeApi = async () => {
  const response = await appWith(works).app.request("/openapi.json");
  const document = (await response.json()) as Document;
  const operations = Object.entries(document.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, { operationId, tags, responses }]) => [
      `${method} ${path}`,
      [
        operationId,
        tags.join(),
        Object.fromEntries(
          Object.entries(responses).map(([status, answer]) => [status, schemaOf(answer)]),
        ),
      ],
    ]),
  );
  return { document, operations: Object.fromEntries(operations) as Record<string, unknown> };
};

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
    const { document } = await describeApi();

    expect(document).toMatchObject({
      openapi: expect.stringMatching(/^3\./),
      info: { title: "profile-hub API" },
      components: {
        schemas: {
          Health: { required: ["status"], properties: { status: { const: "healthy" } } },
          Administrator: { required: ["email"] },
          Project: { required: expect.arrayContaining(["name", "displayOrder"]) },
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

  test("describes what every route answers", async () => {
    const { operations } = await describeApi();

    expect(operations).toEqual({
      "get /api/health": ["getHealth", "Health", { 200: "Health", 500: "Error" }],
      "get /api/public/portfolio": [
        "listPublicProjects",
        "Public",
        { 200: "PublicProject[]", 400: "Error" },
      ],
      "get /api/admin/portfolio": [
        "listProjects",
        "Portfolio",
        { 200: "Project[]", 400: "Error", 401: "Error" },
      ],
      "post /api/admin/portfolio": [
        "createProject",
        "Portfolio",
        { 201: "Project", 400: "Error", 401: "Error" },
      ],
      "patch /api/admin/portfolio/order": [
        "reorderProjects",
        "Portfolio",
        { 204: "Reordered", 400: "Error", 401: "Error" },
      ],
      "get /api/admin/portfolio/{id}": [
        "getProject",
        "Portfolio",
        { 200: "Project", 400: "Error", 401: "Error", 404: "Error" },
      ],
      "put /api/admin/portfolio/{id}": [
        "updateProject",
        "Portfolio",
        { 200: "Project", 400: "Error", 401: "Error", 404: "Error" },
      ],
      "delete /api/admin/portfolio/{id}": [
        "deleteProject",
        "Portfolio",
        { 204: "Deleted", 400: "Error", 401: "Error", 404: "Error" },
      ],
      "post /api/admin/auth/login": [
        "signIn",
        "Authentication",
        { 200: "Administrator", 400: "Error", 401: "Error", 429: "Error" },
      ],
      "get /api/admin/auth/me": [
        "getCurrentAdministrator",
        "Authentication",
        { 200: "Administrator", 401: "Error" },
      ],
      "post /api/admin/auth/refresh": [
        "refreshSession",
        "Authentication",
        { 200: "Administrator", 401: "Error" },
      ],
      "post /api/admin/auth/logout": [
        "signOut",
        "Authentication",
        { 204: "Signed out", 401: "Error" },
      ],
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
