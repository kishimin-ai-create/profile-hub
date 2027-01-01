import { pbkdf2Sync } from "node:crypto";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

const auth = "*/api/admin/auth";
export const administrator = { email: "admin@example.com", password: "an invented password" };
const { email } = administrator;
const passwordKey = pbkdf2Sync(
  administrator.password,
  `profile-hub:${email}`,
  600_000,
  32,
  "sha256",
).toString("base64url");

/** An answer in the shape that every error of the API has. */
export const failure = (status: number, code: string, fields: string[] = []) =>
  HttpResponse.json(
    { error: { code, message: "", fields: fields.map((field) => ({ field, reason: "" })) } },
    { status },
  );

/** Stands in for the API during a test file. The session starts signed in. It keeps every sign-in. */
export const startFakeApi = () => {
  const session = { isActive: true };
  const guarded = (answer: () => Response) => () =>
    session.isActive ? answer() : failure(401, "unauthenticated");
  const signIns: unknown[] = [];
  const server = setupServer(
    // Nothing is registered unless a test says so.
    http.get("*/api/admin/portfolio", () => HttpResponse.json([])),
    http.get("*/api/admin/favourites", () => HttpResponse.json([])),
    http.get("*/api/admin/skills", () => HttpResponse.json([])),
    http.get("*/api/admin/links", () => HttpResponse.json([])),
    http.get("*/api/admin/profile", () => HttpResponse.json(null)),
    http.post(`${auth}/login`, async ({ request }) => {
      const credentials = await request.json();
      signIns.push(credentials);
      session.isActive = JSON.stringify(credentials) === JSON.stringify({ email, passwordKey });
      return session.isActive ? HttpResponse.json({ email }) : failure(401, "sign_in_failed");
    }),
    http.post(
      `${auth}/refresh`,
      guarded(() => HttpResponse.json({ email })),
    ),
    http.post(
      `${auth}/logout`,
      guarded(() => {
        session.isActive = false;
        return new HttpResponse(null, { status: 204 });
      }),
    ),
  );

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  afterEach(() => {
    session.isActive = true;
    signIns.length = 0;
    server.resetHandlers();
  });
  afterAll(() => {
    server.close();
  });
  return { server, session, signIns };
};
