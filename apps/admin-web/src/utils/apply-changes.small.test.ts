import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { applyChanges } from "./apply-changes";

const entries = (...ids: number[]) => ids.map((id) => ({ id }));
const id = fc.nat(9);
const change = fc.oneof(fc.record({ order: fc.uniqueArray(id) }), fc.record({ deleted: id }));
const list = fc.uniqueArray(id).map((ids) => entries(...ids));

describe("applyChanges", () => {
  test("orders the named entries, keeps the others, and removes the deleted one", () => {
    expect(applyChanges(entries(1, 2, 3), [{ order: [3, 2] }])).toEqual(entries(1, 3, 2));
    expect(applyChanges(entries(1, 2, 3), [{ deleted: 2 }])).toEqual(entries(1, 3));
  });

  test("applies the changes one after the other", () => {
    const changes = [{ order: [3, 2, 1] }, { deleted: 2 }, { order: [1, 3] }];

    expect(applyChanges(entries(1, 2, 3), changes)).toEqual(entries(1, 3));
  });

  test("changes nothing when the list already contains the change", async () => {
    await fc.assert(
      fc.property(list, change, (current, each) => {
        const once = applyChanges(current, [each]);

        expect(applyChanges(once, [each])).toEqual(once);
      }),
    );
  });

  test("never adds or repeats an entry", async () => {
    await fc.assert(
      fc.property(list, fc.array(change), (current, changes) => {
        const after = applyChanges(current, changes);

        expect(new Set(after).size).toBe(after.length);
        expect(current).toEqual(expect.arrayContaining(after));
      }),
    );
  });
});
