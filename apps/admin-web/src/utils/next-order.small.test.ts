import { expect, test } from "vitest";
import { nextOrder } from "./next-order";

test("a new entry comes after every other one, whatever their order", () => {
  expect(nextOrder([])).toBe(0);
  expect(nextOrder([{ displayOrder: 7 }, { displayOrder: 2 }])).toBe(8);
});
