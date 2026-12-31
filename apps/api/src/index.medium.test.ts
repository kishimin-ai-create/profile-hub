import { expect, test } from "bun:test";

import worker from "./index";
import { openLocalDatabase } from "./infrastructures/db/local-database";

test("the Worker answers that it is healthy when it reaches its database", async () => {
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

  expect(response.status).toBe(200);
  expect(body).toEqual({ status: "healthy" });
});
