import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { criteriaMessages, featureMessages, splitMessage, videoMessages } from "./messages.mjs";
import { chapters, inJapanese, scenesOf, wrap } from "./scenes.mjs";
import { translatedScenarios } from "./translations.mjs";

const translation = [
  "# 最初のページを作る",
  "## Acceptance criteria",
  "```gherkin",
  "# en: Home",
  "機能: 最初のページ",
  "# en: Open",
  "シナリオ: 開く",
  "もし 開く",
  "ならば 見える",
  "```",
  "## Notes",
  "y",
].join("\n");
const translated = translatedScenarios(new Map([[7, translation]]));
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
  it("sends the title and the names of the scenarios, with a link to their place", () => {
    const [message] = criteriaMessages(7, translation, "https://o.github.io/r/");
    assert.match(message, /#7 最初のページを作る/);
    assert.match(message, /^- 開く$/m);
    assert.match(message, /https:\/\/o\.github\.io\/r\/#issue-7/);
    assert.doesNotMatch(message, /Home|Open|Notes/);
  });

  it("sends nothing for an issue without scenarios", () => {
    assert.deepEqual(criteriaMessages(7, "# 題\n## Engineering checks\n- [ ] a", ""), []);
  });

  it("sends the scenarios of a pull request in Japanese", () => {
    const feature = "Feature: Home\n  Scenario: Open\n    When opened\n";
    const text = featureMessages(pullRequest, [feature], translated).join("\n");
    assert.match(text, /#9 Add home[\s\S]*\*\*開く\*\*[\s\S]*もし 開く[\s\S]*ならば 見える/);
    assert.doesNotMatch(text, /opened/);
  });

  it("sends a scenario without a translation in English, and says so", () => {
    const feature = "Feature: Home\n  Scenario: Close\n    When closed\n";
    const text = featureMessages(pullRequest, [feature], translated).join("\n");
    assert.match(text, /Close.*日本語訳がありません[\s\S]*When closed/);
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
      steps: [{ title: "前提 a" }, { title: "ならば b" }],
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

describe("scenes in Japanese", () => {
  const scene = (title) => ({ title, steps: ["When opened"], passed: true, clips: [] });

  it("shows the Japanese name and steps of a scenario", () => {
    const shown = inJapanese(scene("Home / Open"), translated);
    assert.equal(shown.title, "最初のページ / 開く");
    assert.deepEqual(shown.steps, ["もし 開く", "ならば 見える"]);
  });

  it("keeps which example of an outline it is", () => {
    assert.equal(
      inJapanese(scene("Home / Open / Example #2"), translated).title,
      "最初のページ / 開く（2）",
    );
  });

  it("shows the values of the example that ran", () => {
    const outline = [
      "## Acceptance criteria",
      "```gherkin",
      "# en: Home",
      "機能: 最初のページ",
      "# en: Open",
      "シナリオアウトライン: 開く",
      "もし <ページ> を <方法> 開く",
      "例:",
      "| ページ | 方法 |",
      "| 趣味 | 直接 |",
      "| 連絡先 | 戻って |",
      "```",
    ].join("\n");
    const shown = inJapanese(
      scene("Home / Open / Example #2"),
      translatedScenarios(new Map([[7, outline]])),
    );
    assert.deepEqual(shown.steps, ["もし 連絡先 を 戻って 開く"]);
  });

  it("keeps a scenario without a translation", () => {
    assert.deepEqual(inJapanese(scene("Home / Close"), translated), scene("Home / Close"));
  });
});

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
