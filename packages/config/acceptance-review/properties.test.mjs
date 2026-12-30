import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as fc from "fast-check";

import { reviewMessage } from "./messages.mjs";
import { wrap } from "./scenes.mjs";

// Only the lengths matter here. Text of random characters takes minutes to reduce to a small example.
const length = fc.integer({ min: 0, max: 300 });
const scenes = fc
  .array(fc.record({ feature: length, name: length, passed: fc.boolean() }), {
    minLength: 1,
    maxLength: 60,
    size: "max",
  })
  .map((each) =>
    each.map(({ feature, name, passed }, index) => ({
      feature: `${index}${"機".repeat(feature)}`,
      title: `feature / ${"場".repeat(name)}`,
      passed,
      clips: [{ browser: "Firefox", path: "a.webm" }],
    })),
  );

describe("message about a pull request", () => {
  it("always fits into Discord and keeps its links", async () => {
    const links = { page: "https://example.com/page", video: "https://example.com/video" };
    await fc.assert(
      fc.property(scenes, (each) => {
        const message = reviewMessage(
          { number: 9, html_url: "https://example.com/pull/9" },
          each,
          links,
        );
        assert.ok(message.length <= 2000, `${message.length} characters`);
        assert.ok(message.includes(links.page));
        assert.ok(message.includes(links.video));
      }),
    );
  });
});

describe("text in the video", () => {
  it("loses nothing when it is wrapped", async () => {
    const text = fc.string({ unit: "grapheme" }).map((each) => each.replaceAll("\n", ""));
    await fc.assert(
      fc.property(text, fc.integer({ min: 2, max: 80 }), (words, width) => {
        assert.equal(wrap(words, width).replaceAll("\n", ""), words);
      }),
    );
  });
});
