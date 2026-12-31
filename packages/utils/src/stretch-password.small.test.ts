import { pbkdf2Sync } from "node:crypto";

import { describe, expect, test } from "bun:test";

import { stretchPassword } from "./stretch-password";

describe("stretchPassword", () => {
  test("is PBKDF2-SHA256 with 600,000 rounds and a salt from the email address", async () => {
    const expected = pbkdf2Sync(
      "invented password",
      "profile-hub:admin@example.com",
      600_000,
      32,
      "sha256",
    );

    expect(await stretchPassword("admin@example.com", "invented password")).toBe(
      expected.toString("base64url"),
    );
  });

  test("gives the same key however the same address and password are typed", async () => {
    const composed = await stretchPassword("admin@example.com", "caf\u00e9");
    const decomposed = await stretchPassword(" Admin@Example.com ", "cafe\u0301");

    expect(decomposed).toBe(composed);
  });
});
