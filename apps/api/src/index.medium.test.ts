import { expect, spyOn, test } from "bun:test";

import { openLocalDatabase } from "./infrastructures/db/local-database";

test("the Worker answers that it is healthy, and logs only the request as JSON", async () => {
  const lines = spyOn(console, "info").mockReturnValue();
  // Imported here, because starting the Worker must not log anything.
  const { default: worker } = await import("./index");
  const { database, close } = await openLocalDatabase({ persist: false });
  const environment = {
    DB: database.$client,
    JWT_SECRET: "an-invented-secret-of-32-letters",
    PUBLIC_WEB_ORIGIN: "https://public.example.com",
    ADMIN_WEB_ORIGIN: "https://admin.example.com",
  };

  const response = await worker.fetch(new Request("http://localhost/api/health"), environment);
  const body = await response.json();
  await close();
  const logged = lines.mock.calls.map(([line]) => JSON.parse(String(line)) as unknown);
  lines.mockRestore();

  expect(response.status).toBe(200);
  expect(body).toEqual({ status: "healthy" });
  expect(logged).toEqual([
    expect.objectContaining({
      logger: "api",
      message: "Request",
      properties: expect.objectContaining({ path: "/api/health", status: 200 }),
    }),
  ]);
});
