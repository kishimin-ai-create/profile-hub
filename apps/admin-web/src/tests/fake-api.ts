import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

const auth = "*/api/admin/auth";
const email = "admin@example.com";

/** An answer in the shape that every error of the API has. */
export const failure = (status: number, code: string, fields: string[] = []) =>
  HttpResponse.json(
    { error: { code, message: "", fields: fields.map((field) => ({ field, reason: "" })) } },
    { status },
  );

/** Stands in for the API during a test file. The session starts signed in. */
export const startFakeApi = () => {
  const session = { isActive: true };
  const guarded = (answer: () => Response) => () =>
    session.isActive ? answer() : failure(401, "unauthenticated");
  const server = setupServer(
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
    server.resetHandlers();
  });
  afterAll(() => {
    server.close();
  });
  return { server, session };
};
