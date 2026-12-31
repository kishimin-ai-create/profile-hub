import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import { displayOrder, idParameter, requiredText, webAddress } from "./fields";

const isAccepted = (value: unknown) => webAddress.safeParse(value).success;

describe("webAddress", () => {
  test("accepts every address of the web and leads to the same place", async () => {
    await fc.assert(
      fc.property(fc.webUrl({ withQueryParameters: true, withFragments: true }), (url) => {
        expect(new URL(webAddress.parse(url)).href).toBe(new URL(url).href);
      }),
    );
  });

  test("lets nothing through that a browser would not open as a web page", async () => {
    const scheme = fc.constantFrom(
      "javascript:",
      "JavaScript:",
      "java\nscript:",
      " data:",
      "ftp://",
    );
    const risky = fc.tuple(scheme, fc.string()).map((parts) => parts.join(""));
    await fc.assert(
      fc.property(fc.oneof(risky, fc.string()), (text) => {
        const [address = "https://example.com"] = [webAddress.safeParse(text).data];
        expect(address).toMatch(/^https?:\/\//);
      }),
    );
  });

  test("refuses javascript, even when it is disguised", () => {
    expect(["javascript:alert(1)", "java\tscript:alert(1)"].map(isAccepted)).toEqual([
      false,
      false,
    ]);
  });

  test("ends at 2000 characters", () => {
    const start = "https://example.com/";

    expect(isAccepted(start.padEnd(2000, "a"))).toBe(true);
    expect(isAccepted(start.padEnd(2001, "a"))).toBe(false);
  });
});

test("requiredText leaves out surrounding space and needs something else", () => {
  const text = requiredText(3);

  expect(text.parse("  abc ")).toBe("abc");
  expect(["   ", "", "abcd"].map((value) => text.safeParse(value).success)).toEqual([
    false,
    false,
    false,
  ]);
});

test("displayOrder starts at 0, and an id at 1", () => {
  expect([-1, 0].map((value) => displayOrder.safeParse(value).success)).toEqual([false, true]);
  expect(["0", "1", "a", "1.5"].map((id) => idParameter.safeParse({ id }).success)).toEqual([
    false,
    true,
    false,
    false,
  ]);
});
