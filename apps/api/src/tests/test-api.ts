import { stretchPassword } from "@profile-hub/utils/password";
import { sql } from "drizzle-orm";

import { createApp } from "../app";
import { administratorStatement } from "../infrastructures/db/administrator-statement";
import { openTestDatabase } from "./test-database";

const email = "admin@example.com";
const password = "an invented password";

/** Starts the API with an empty database, once for visitors and once for the administrator. */
export const startTestApi = async () => {
  const { database, close } = await openTestDatabase();
  await database.run(sql.raw(await administratorStatement(email, password)));
  const app = createApp({
    database,
    settings: {
      jwtSecret: "an-invented-secret-of-32-letters",
      allowedOrigins: [],
      isAdminWebSecure: true,
    },
    logger: { info: () => undefined, error: () => undefined },
  });

  const callAs =
    (headers: Record<string, string>) =>
    (method: string, path: string, body?: unknown): Promise<Response> =>
      Promise.resolve(
        app.request(path, {
          method,
          headers: { "Content-Type": "application/json", ...headers },
          ...(body !== undefined && { body: JSON.stringify(body) }),
        }),
      );
  const visitor = callAs({});
  const passwordKey = await stretchPassword(email, password);
  const signedIn = await visitor("POST", "/api/admin/auth/login", { email, passwordKey });
  const [cookie = ""] = String(signedIn.headers.get("Set-Cookie")).split(";");
  return { database, close, visitor, administrator: callAs({ Cookie: cookie }) };
};

export type TestApi = Awaited<ReturnType<typeof startTestApi>>;
