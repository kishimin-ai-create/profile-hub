import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";

import { isReordering } from "./order";

const ids = fc.uniqueArray(fc.integer({ min: 1 }), { minLength: 1 });
const idsInTwoOrders = ids.chain((list) =>
  fc.tuple(fc.constant(list), fc.shuffledSubarray(list, { minLength: list.length })),
);

describe("isReordering", () => {
  test("accepts every order of the same entries", async () => {
    await fc.assert(
      fc.property(idsInTwoOrders, ([current, next]) => {
        expect(isReordering(current, next)).toBe(true);
      }),
    );
  });

  test("refuses an order that leaves an entry out, repeats one or adds one", async () => {
    await fc.assert(
      fc.property(idsInTwoOrders, ([current, [first = 0, ...others]]) => {
        expect(isReordering(current, others)).toBe(false);
        expect(isReordering(current, [first, first, ...others])).toBe(false);
        expect(isReordering(current, [-first, ...others])).toBe(false);
      }),
    );
  });

  test("refuses to name one entry twice instead of another", () => {
    expect(isReordering([1, 2], [2, 2])).toBe(false);
  });
});
