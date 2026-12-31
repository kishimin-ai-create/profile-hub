import { stretchPassword } from "@profile-hub/utils/password";
import { afterAll, beforeAll, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { eq, sql } from "drizzle-orm";
import { sign } from "hono/jwt";

import { createApp } from "../app";
import { administratorStatement } from "../infrastructures/db/administrator-statement";
import { revokedSessions, signInAttempts, users } from "../infrastructures/db/schema";
import { openTestDatabase } from "../tests/test-database";

const email = "o'neil@example.com";
const password = "an invented password";
const jwtSecret = "an-invented-secret-of-32-letters";
const minute = 60_000;

let local: Awaited<ReturnType<typeof openTestDatabase>>;
let app: ReturnType<typeof createApp>;
let passwordKey: string;
const logs: unknown[] = [];

beforeAll(async () => {
  local = await openTestDatabase();
  await local.database.run(sql.raw(await administratorStatement(` O'Neil@Example.com `, password)));
  passwordKey = await stretchPassword(email, password);
  const log = (...entry: unknown[]) => void logs.push(entry);
  app = createApp({
    database: local.database,
    settings: { jwtSecret, allowedOrigins: [], isAdminWebSecure: true },
    logger: { info: log, error: log },
  });
});

beforeEach(async () => {
  setSystemTime();
  await local.database.delete(signInAttempts).where(sql`true`);
});

afterAll(async () => {
  setSystemTime();
  await local.close();
});

const signInWith = (credentials: object, address = "203.0.113.7") =>
  app.request("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": address },
  });
const cookieOf = (response: Response) => String(response.headers.get("Set-Cookie")).split(";")[0];
const signInAsAdministrator = async () => cookieOf(await signInWith({ email, passwordKey }));
const call = (path: string, cookie: string | undefined, method = "GET") =>
  app.request(`/api/admin/auth/${path}`, { method, headers: { Cookie: String(cookie) } });

const wrongKey = "A".repeat(43);

describe("signing in", () => {
  test("starts a session for the administrator", async () => {
    const response = await signInWith({ email: "O'NEIL@example.com", passwordKey });
    const me = await call("me", cookieOf(response));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ email });
    expect(await me.json()).toEqual({ email });
  });

  test("keeps the session where neither scripts nor other sites get it", async () => {
    const response = await signInWith({ email, passwordKey });

    expect(response.headers.get("Set-Cookie")).toMatch(
      /^__Host-session=[^;]+; Path=\/; Expires=[^;]+; HttpOnly; Secure; SameSite=Strict$/,
    );
  });

  test("answers an unknown address and a wrong password in exactly the same way", async () => {
    const unknown = await signInWith({ email: "nobody@example.com", passwordKey });
    const wrong = await signInWith({ email, passwordKey: wrongKey });

    expect(unknown.status).toBe(401);
    expect(await unknown.json()).toMatchObject({ error: { code: "sign_in_failed" } });
    expect(wrong.status).toBe(401);
    expect(await wrong.text()).toBe(
      await (await signInWith({ email: "a@b.example", passwordKey })).text(),
    );
    expect(wrong.headers.get("Set-Cookie")).toBeNull();
  });

  test.each([
    ["email", { email: "admin", passwordKey: wrongKey }],
    ["passwordKey", { email, passwordKey: "an invented password" }],
  ])("names the field %s when it is wrong", async (field, credentials) => {
    const response = await signInWith(credentials);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { fields: [{ field }] } });
  });

  test("stores neither the password nor what the browser sent", async () => {
    const [user] = await local.database.select().from(users);

    expect(user?.passwordHash).toMatch(/^[0-9a-f]{32}\.[0-9a-f]{64}$/);
    expect(user?.email).toBe(email);
  });
});

test("the cookie of a session works without HTTPS in development", async () => {
  const development = createApp({
    database: local.database,
    settings: { jwtSecret, allowedOrigins: [], isAdminWebSecure: false },
    logger: { info: () => undefined, error: () => undefined },
  });

  const response = await development.request("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, passwordKey }),
    headers: { "Content-Type": "application/json" },
  });

  expect(response.headers.get("Set-Cookie")).toMatch(
    /^session=[^;]+; Path=\/; Expires=[^;]+; HttpOnly; SameSite=Strict$/,
  );
});

describe("repeated failures", () => {
  const failFiveTimes = () =>
    Promise.all(Array.from({ length: 5 }, () => signInWith({ email, passwordKey: wrongKey })));

  test("pause every attempt from that address, also a correct one", async () => {
    const failures = await failFiveTimes();
    const next = await signInWith({ email, passwordKey });
    const elsewhere = await signInWith({ email, passwordKey }, "203.0.113.8");

    expect(failures.map(({ status }) => status)).toEqual([401, 401, 401, 401, 401]);
    expect(next.status).toBe(429);
    expect(await next.json()).toMatchObject({ error: { code: "too_many_attempts" } });
    expect(elsewhere.status).toBe(200);
  });

  test("are forgotten after 15 minutes, however often somebody tries meanwhile", async () => {
    const start = Date.now();
    setSystemTime(start);
    await failFiveTimes();
    setSystemTime(start + 15 * minute - 1);
    const early = await signInWith({ email, passwordKey });
    setSystemTime(start + 15 * minute);
    const late = await signInWith({ email, passwordKey: wrongKey });
    const [attempts] = await local.database.select().from(signInAttempts);

    expect(early.status).toBe(429);
    expect(late.status).toBe(401);
    expect(attempts).toMatchObject({ count: 1, endsAt: new Date(start + 30 * minute) });
  });

  test("are forgotten after signing in, with the old ones of other addresses", async () => {
    const past = { address: "old", count: 1, endsAt: new Date(Date.now() - 1) };
    const current = { address: "current", count: 1, endsAt: new Date(Date.now() + minute) };
    await local.database.insert(signInAttempts).values([past, current]);

    await signInAsAdministrator();
    const left = await local.database.select().from(signInAttempts);

    expect(left).toEqual([current]);
  });
});

describe("the admin API", () => {
  const claims = { sid: "invented", sub: "1", start: Date.now(), exp: 4_000_000_000 };

  test.each([
    ["missing", () => Promise.resolve("")],
    ["unreadable", () => Promise.resolve("__Host-session=nonsense")],
    ["tampered", async () => `__Host-session=${await sign(claims, "another secret", "HS256")}`],
    ["incomplete", async () => `__Host-session=${await sign({}, jwtSecret, "HS256")}`],
  ])("requires authentication when the credentials are %s", async (_, credentials) => {
    const response = await call("me", await credentials());

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: "unauthenticated" } });
  });

  test.each(["/api/admin/portfolio", "/api/admin/auth/login", "/api/admin/anything/else"])(
    "requires authentication for %s, whether it exists or not",
    async (path) => {
      expect((await app.request(path)).status).toBe(401);
    },
  );

  test("requires authentication when the administrator does not exist any more", async () => {
    const token = await sign({ ...claims, sub: "999" }, jwtSecret, "HS256");

    expect((await call("me", `__Host-session=${token}`)).status).toBe(401);
  });

  test("requires authentication once the session is an hour old", async () => {
    const start = Date.now();
    setSystemTime(start);
    const cookie = await signInAsAdministrator();
    setSystemTime(start + 59 * minute);
    const before = await call("me", cookie);
    setSystemTime(start + 60 * minute);
    const after = await call("me", cookie);

    expect([before.status, after.status]).toEqual([200, 401]);
  });
});

describe("refreshing", () => {
  test("lets the session last another hour", async () => {
    const start = Date.now();
    setSystemTime(start);
    const first = await signInAsAdministrator();
    setSystemTime(start + 59 * minute);
    const refreshed = await call("refresh", first, "POST");
    setSystemTime(start + 100 * minute);
    const later = await call("me", cookieOf(refreshed));

    expect(await refreshed.json()).toEqual({ email });
    expect(later.status).toBe(200);
  });

  test("does not let a session last longer than a day", async () => {
    const now = Date.now();
    setSystemTime(now);
    const start = now - (24 * 60 - 10) * minute;
    const exp = Math.floor(now / 1000) + 60;
    const token = await sign({ sid: "long", sub: "1", start, exp }, jwtSecret, "HS256");
    const refreshed = cookieOf(await call("refresh", `__Host-session=${token}`, "POST"));
    setSystemTime(now + 9 * minute);
    const before = await call("me", refreshed);
    setSystemTime(now + 10 * minute);
    const after = await call("me", refreshed);

    expect([before.status, after.status]).toEqual([200, 401]);
  });
});

describe("signing out", () => {
  test("ends the session with every token of it, and no other session", async () => {
    const other = await signInAsAdministrator();
    const first = await signInAsAdministrator();
    const second = cookieOf(await call("refresh", first, "POST"));

    const response = await call("logout", second, "POST");

    expect(response.status).toBe(204);
    expect(response.headers.get("Set-Cookie")).toMatch(/^__Host-session=; Max-Age=0; /);
    expect((await call("me", first)).status).toBe(401);
    expect((await call("me", second)).status).toBe(401);
    expect((await call("me", other)).status).toBe(200);
  });

  test("remembers an ended session until its tokens have expired", async () => {
    await local.database.insert(revokedSessions).values({ id: "old", expiresAt: new Date(0) });
    const ended = await signInAsAdministrator();
    await call("logout", ended, "POST");

    await call("logout", await signInAsAdministrator(), "POST");
    const old = await local.database
      .select()
      .from(revokedSessions)
      .where(eq(revokedSessions.id, "old"));

    expect(old).toEqual([]);
    expect((await call("me", ended)).status).toBe(401);
  });
});

test("the log contains no password, hash or token", async () => {
  const cookie = String(await signInAsAdministrator());
  await call("me", cookie);
  await signInWith({ email, passwordKey: wrongKey });
  const [user] = await local.database.select().from(users);
  const text = JSON.stringify(logs);

  expect(text).toContain("/api/admin/auth/login");
  expect(text).not.toContain(password);
  expect(text).not.toContain(passwordKey);
  expect(text).not.toContain(String(user?.passwordHash));
  expect(text).not.toContain(cookie.replace("__Host-session=", ""));
});
