import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { supportedBrowsers } from "../playwright/browsers.ts";
import { captionArea, placeOf } from "./layout.mjs";

const names = supportedBrowsers({}).map(({ name }) => name);
const areas = [captionArea, ...names.map(placeOf)];
const pairs = areas.flatMap((one, index) => areas.slice(index + 1).map((other) => [one, other]));

describe("where the browsers are in the picture", () => {
  it("has a place for each of the six browsers", () => {
    assert.equal(names.length, 6);
    names.forEach((name) => assert.ok(placeOf(name).width > 0));
  });

  it("keeps everything inside the picture", () => {
    areas.forEach(({ x, y, width, height }) => {
      assert.ok(x >= 0);
      assert.ok(y >= 0);
      assert.ok(x + width <= 1920);
      assert.ok(y + height <= 1080);
    });
  });

  it("lets nothing cover the captions or another browser", () => {
    const apart = (one, other) =>
      [
        one.x + one.width <= other.x,
        other.x + other.width <= one.x,
        one.y + one.height <= other.y,
        other.y + other.height <= one.y,
      ].includes(true);
    pairs.forEach(([one, other]) => assert.ok(apart(one, other)));
  });

  it("refuses a browser without a place", () => {
    assert.throws(() => placeOf("Netscape"), /Netscape/);
  });
});
