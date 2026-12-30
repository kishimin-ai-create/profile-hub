import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { criteriaMessages, featureMessages, splitMessage, videoMessages } from "./messages.mjs";
import { chapters, scenesOf, wrap } from "./scenes.mjs";

const issue = {
  number: 7,
  title: "Home",
  html_url: "https://github.com/o/r/issues/7",
  body: "## Problem\nx\n## Acceptance criteria\n```gherkin\nシナリオ: 開く\n```\n## Notes\ny",
};
const pullRequest = { number: 9, title: "Add home", html_url: "https://github.com/o/r/pull/9" };

describe("splitting a message", () => {
  it("keeps a short message whole", () => {
    assert.deepEqual(splitMessage("a\nb", 10), ["a\nb"]);
  });

  it("splits between lines, within the limit, and loses nothing", () => {
    const text = Array.from({ length: 50 }, (_, index) => `line ${index}`).join("\n");
    const parts = splitMessage(text, 60);
    assert.ok(parts.every((part) => part.length <= 60));
    assert.equal(parts.join("\n"), text);
  });

  it("closes and reopens a code block that it splits", () => {
    const parts = splitMessage(
      ["```gherkin", "a".repeat(20), "b".repeat(20), "```"].join("\n"),
      45,
    );
    assert.equal(parts.length, 2);
    parts.forEach((part) => assert.match(part, /^```gherkin\n[^`]+\n```$/));
  });

  it("cuts a line that is longer than a message", () => {
    const parts = splitMessage("x".repeat(25), 10);
    assert.deepEqual(parts, ["x".repeat(10), "x".repeat(10), "x".repeat(5)]);
  });
});

describe("messages for people", () => {
  it("sends the names of the scenarios without the other sections", () => {
    const [message] = criteriaMessages(issue, "https://o.github.io/r/");
    assert.match(message, /#7 Home/);
    assert.match(message, /^- 開く$/m);
    assert.doesNotMatch(message, /Problem|Notes/);
  });

  it("sends nothing for an issue without criteria", () => {
    assert.deepEqual(criteriaMessages({ ...issue, body: "## Problem\nx" }, ""), []);
    assert.deepEqual(criteriaMessages({ ...issue, body: null }, ""), []);
  });

  it("sends every feature of a pull request", () => {
    const text = featureMessages(pullRequest, [
      { path: "acceptance/features/a.feature", text: "機能: A\n" },
      { path: "acceptance/features/b.feature", text: "機能: B\n" },
    ]).join("\n");
    assert.match(text, /#9 Add home[\s\S]*a\.feature[\s\S]*機能: A[\s\S]*b\.feature[\s\S]*機能: B/);
  });

  it("says whether the scenarios passed, and where the video is", () => {
    const scenes = [{ passed: true }, { passed: false }];
    const [message] = videoMessages(pullRequest, scenes, "https://youtu.be/x");
    assert.match(message, /2 .*1 .*失敗/);
    assert.match(message, /https:\/\/youtu\.be\/x/);
  });
});

const run = (projectName, status, path) => ({
  projectName,
  results: [
    {
      status,
      duration: 1000,
      // playwright-bdd joins a Japanese keyword and its step without a space.
      steps: [{ title: "前提a" }, { title: "ならば b" }],
      attachments: [{ name: "trace" }, { name: "video", path }],
    },
  ],
});
const spec = (title, tests) => ({ title, file: "features/home.feature.spec.js", tests });
const report = {
  suites: [
    {
      title: "features/home.feature.spec.js",
      file: "features/home.feature.spec.js",
      suites: [
        {
          title: "ホーム",
          specs: [
            // Playwright lists a scenario once for every browser.
            spec("開く", [run("chromium", "passed", "c.webm")]),
            spec("開く", [run("webkit", "passed", "w.webm")]),
          ],
          suites: [{ title: "例", specs: [spec("#1", [run("chromium", "failed", "1.webm")])] }],
        },
      ],
    },
  ],
};

describe("scenes of the video", () => {
  it("puts the browsers of one scenario into one scene", () => {
    assert.deepEqual(scenesOf(report)[0], {
      title: "ホーム / 開く",
      steps: ["前提 a", "ならば b"],
      passed: true,
      clips: [
        { browser: "chromium", path: "c.webm" },
        { browser: "webkit", path: "w.webm" },
      ],
    });
  });

  it("includes nested scenarios, and tells a failure", () => {
    const [, nested] = scenesOf(report);
    assert.equal(nested.title, "ホーム / 例 / #1");
    assert.equal(nested.passed, false);
  });

  it("keeps only the features it is asked for", () => {
    assert.equal(scenesOf(report, ["acceptance/features/home.feature"]).length, 2);
    assert.deepEqual(scenesOf(report, ["acceptance/features/other.feature"]), []);
  });

  it("lists when each scene starts", () => {
    const scenes = [{ title: "a" }, { title: "b" }, { title: "c" }];
    assert.equal(chapters(scenes, [62, 5, 3]), "0:00 a\n1:02 b\n1:07 c");
  });

  it("wraps by width, where a Japanese character is twice as wide", () => {
    assert.equal(wrap("あいうえお", 4), "あい\nうえ\nお");
    assert.equal(wrap("abcdef", 4), "abcd\nef");
  });
});
