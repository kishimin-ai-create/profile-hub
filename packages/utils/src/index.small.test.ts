import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import { isSection } from "./index";

describe("isSection", () => {
  test("knows both sections", () => {
    expect(["engineering", "hobby"].map(isSection)).toEqual([true, true]);
  });

  test("refuses every other text, also the names every object has", async () => {
    const inherited = fc.constantFrom("toString", "constructor", "__proto__", "Hobby", "hobby ");
    const other = fc.string().filter((text) => !["engineering", "hobby"].includes(text));
    await fc.assert(
      fc.property(fc.oneof(inherited, other), (text) => {
        expect(isSection(text)).toBe(false);
      }),
    );
  });
});
