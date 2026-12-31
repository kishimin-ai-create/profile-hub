import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { canMove, type Direction, moveEntry } from "./move-entry";

const direction = fc.constantFrom<Direction>("up", "down");
const listAndIndex = fc
  .uniqueArray(fc.integer(), { minLength: 1 })
  .chain((entries) => fc.tuple(fc.constant(entries), fc.nat(entries.length - 1)));

describe("moveEntry", () => {
  test("exchanges an entry with its neighbour", () => {
    expect(moveEntry(["a", "b", "c"], 1, "up")).toEqual(["b", "a", "c"]);
    expect(moveEntry(["a", "b", "c"], 1, "down")).toEqual(["a", "c", "b"]);
  });

  test("neither loses nor repeats an entry, and leaves the given list alone", async () => {
    await fc.assert(
      fc.property(listAndIndex, direction, ([entries, index], to) => {
        const before = [...entries];
        const after = moveEntry(entries, index, to);

        expect(new Set(after)).toEqual(new Set(entries));
        expect(after).toHaveLength(entries.length);
        expect(entries).toEqual(before);
      }),
    );
  });

  test("moving down and up again changes nothing", async () => {
    await fc.assert(
      fc.property(listAndIndex, ([entries, index]) => {
        fc.pre(canMove(entries.length, index, "down"));

        expect(moveEntry(moveEntry(entries, index, "down"), index + 1, "up")).toEqual(entries);
      }),
    );
  });
});

test("only the ends of a list have no place to go", () => {
  expect([0, 1, 2].map((index) => canMove(3, index, "up"))).toEqual([false, true, true]);
  expect([0, 1, 2].map((index) => canMove(3, index, "down"))).toEqual([true, true, false]);
  expect(moveEntry(["a", "b", "c"], 0, "up")).toEqual(["a", "b", "c"]);
  expect(moveEntry(["a", "b", "c"], 2, "down")).toEqual(["a", "b", "c"]);
});
