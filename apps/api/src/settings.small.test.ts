import { describe, expect, test } from "bun:test";

import { readSettings } from "./settings";

const environment = {
  JWT_SECRET: "an-invented-secret-of-32-letters",
  PUBLIC_WEB_ORIGIN: "http://localhost:3000",
  ADMIN_WEB_ORIGIN: "https://admin.example.com/",
};

describe("readSettings", () => {
  test("reads the secret and the origins of both sites", () => {
    expect(readSettings(environment)).toEqual({
      jwtSecret: "an-invented-secret-of-32-letters",
      allowedOrigins: ["http://localhost:3000", "https://admin.example.com"],
      isAdminWebSecure: true,
    });
  });

  test("knows that the admin site has no HTTPS in development", () => {
    const local = { ...environment, ADMIN_WEB_ORIGIN: "http://localhost:3002" };

    expect(readSettings(local)).toMatchObject({ isAdminWebSecure: false });
  });

  test.each([
    ["JWT_SECRET", undefined],
    ["JWT_SECRET", "an-invented-secret-of-31-letter"],
    ["PUBLIC_WEB_ORIGIN", undefined],
    ["ADMIN_WEB_ORIGIN", "*"],
    ["ADMIN_WEB_ORIGIN", "ftp://admin.example.com"],
  ])("rejects %s when it is %p", (name, value) => {
    expect(() => readSettings({ ...environment, [name]: value })).toThrow(name);
  });
});
