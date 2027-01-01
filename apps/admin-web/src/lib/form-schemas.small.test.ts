import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  joinNames,
  nameList,
  optionalAddress,
  requiredAddress,
  requiredText,
} from "./form-schemas";

const reasonOf = (result: { error?: { issues: { message: string }[] } | undefined }) =>
  result.error?.issues.map(({ message }) => message);

describe("nameList", () => {
  const name = fc
    .string({ minLength: 1, maxLength: 50 })
    .filter((text) => /^[^\s,、]([^,、\n]*[^\s,、])?$/.test(text));

  test("finds the same names whatever stands between them", async () => {
    await fc.assert(
      fc.property(
        fc.array(name, { minLength: 1, maxLength: 50 }),
        fc.constantFrom(",", ", ", "、", "\n", " ,, "),
        (names, separator) => {
          expect(nameList([]).parse(names.join(separator))).toEqual(names);
        },
      ),
    );
  });

  test.each([
    [" , ", "技術を 1 つ以上入力してください。"],
    [Array.from({ length: 51 }, () => "a").join(), "技術は 50 個以内で入力してください。"],
    [`a,${"b".repeat(51)}`, "技術の名前は、それぞれ 50 文字以内で入力してください。"],
  ])("refuses %s", (text, reason) => {
    expect(reasonOf(nameList([]).safeParse(text))).toEqual([reason]);
  });
});

test("a name in a list may have 50 characters", () => {
  const name = "a".repeat(50);

  expect(nameList([]).parse(name)).toEqual([name]);
});

test("names that nobody edited stay as they are, even with commas", () => {
  const stored = ["Sample, Inc. SDK", ...Array.from({ length: 49 }, () => "a")];
  const schema = nameList(stored);

  expect(schema.parse(joinNames(stored))).toEqual(stored);
  expect(schema.parse("Sample, Inc. SDK")).toEqual(["Sample", "Inc. SDK"]);
});

test("an optional address may be missing, but not wrong", () => {
  expect(optionalAddress.parse("  ")).toBeNull();
  expect(optionalAddress.parse(" https://example.com ")).toBe("https://example.com");
  expect(optionalAddress.safeParse("ftp://example.com").success).toBe(false);
  expect(requiredAddress.safeParse("").success).toBe(false);
});

test("an address ends at 2000 characters", () => {
  const start = "https://example.com/";

  expect(requiredAddress.safeParse(start.padEnd(2000, "a")).success).toBe(true);
  expect(reasonOf(requiredAddress.safeParse(start.padEnd(2001, "a")))).toEqual([
    "URL は 2000 文字以内で入力してください。",
  ]);
});

test("a text names its field and its limit", () => {
  const text = requiredText("名前", 3);

  expect(text.parse(" abc ")).toBe("abc");
  expect(reasonOf(text.safeParse("  "))).toEqual(["名前を入力してください。"]);
  expect(reasonOf(text.safeParse("abcd"))).toEqual(["名前は 3 文字以内で入力してください。"]);
});
