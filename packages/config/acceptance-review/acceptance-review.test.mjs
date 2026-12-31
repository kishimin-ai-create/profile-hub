import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { criteriaMessage, reviewMessage } from "./messages.mjs";
import { introduction, videoDescription, videoTitle } from "./video-words.mjs";
import { chapters, inJapanese, scenesOf, wrap } from "./scenes.mjs";
import { translatedScenarios } from "./translations.mjs";

const translation = [
  "# 最初のページを作る",
  "## Acceptance criteria",
  "```gherkin",
  "# language: ja",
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

const page = "https://o.github.io/r/";
const clips = ["Google Chrome", "Firefox"].map((browser) => ({ browser, path: "a.webm" }));
const scenes = [
  { feature: "最初のページを作る", title: "最初のページを作る / 開く", passed: true, clips },
  { feature: "最初のページを作る", title: "最初のページを作る / 戻る", passed: false, clips },
];

describe("messages for people", () => {
  it("names every acceptance test in one message with a link to the document", () => {
    const message = criteriaMessage(
      new Map([
        [7, translation],
        [8, translation.replace("シナリオ: 開く", "シナリオ: 戻る")],
        [9, "# 文書を書く\n## Engineering checks\n- [ ] a"],
      ]),
      page,
    );
    assert.match(message, /受け入れテストは 2 本.*作業は 3 件/);
    assert.match(message, /https:\/\/o\.github\.io\/r\//);
    assert.match(message, /- 開く\n- 戻る/);
  });

  it("puts the whole review of a pull request into one message", () => {
    const message = reviewMessage(pullRequest, scenes, { page, video: "https://youtu.be/x" });
    assert.match(message, /最初のページを作る/);
    assert.match(message, /Google Chrome・Firefox[\s\S]*成功 1 ・ 失敗 1/);
    assert.match(message, /成功: 開く[\s\S]*失敗: 戻る/);
    assert.match(message, /https:\/\/youtu\.be\/x/);
    assert.match(message, /pull\/9/);
  });

  it("shortens the names of the features when they alone would fill the message", () => {
    const long = Array.from({ length: 9 }, (_, index) => ({
      ...scenes[0],
      feature: `${index}${"あ".repeat(300)}`,
    }));
    const message = reviewMessage(pullRequest, long, { page, video: "https://youtu.be/x" });
    assert.ok(message.length <= 2000);
    assert.match(message, /https:\/\/youtu\.be\/x/);
  });

  it("asks for an answer until the pull request is merged", () => {
    const messageWith = (options) =>
      reviewMessage(pullRequest, scenes, { page, video: "x", ...options });
    assert.match(messageWith({ waits: true }), /recording: ok[\s\S]*recording: changes/);
    assert.doesNotMatch(messageWith({}), /recording:/);
    assert.match(messageWith({}), /\n\n動画: x/);
  });

  it("keeps one message within what Discord accepts, and says what it left out", () => {
    const many = Array.from({ length: 300 }, (_, index) => ({
      ...scenes[0],
      title: `a / 場面${index}`,
    }));
    const message = reviewMessage(pullRequest, many, { page, video: "https://youtu.be/x" });
    assert.ok(message.length <= 2000);
    assert.match(message, /ほか \d+ 場面/);
    assert.match(message, /https:\/\/youtu\.be\/x/);
  });
});

describe("words of the video", () => {
  it("says in the title what the video shows", () => {
    const title = videoTitle(scenes);
    assert.match(title, /最初のページを作る/);
    assert.match(title, /profile-hub/);
    assert.match(title, /2つのブラウザ/);
  });

  it("keeps the title within what YouTube accepts", () => {
    const long = [{ ...scenes[0], feature: "長".repeat(200) }];
    assert.ok([...videoTitle(long)].length <= 100);
    assert.doesNotMatch(videoTitle([{ ...scenes[0], feature: "<b>" }]), /[<>]/);
  });

  it("explains the video, its scenes and where they come from", () => {
    const description = videoDescription(pullRequest, scenes, "0:04 開く");
    assert.match(description, /個人サイト/);
    assert.match(description, /0:04 開く/);
    assert.match(description, /pull\/9/);
  });

  it("opens the video with what it is about", () => {
    const lines = introduction(scenes).join("\n");
    assert.match(lines, /profile-hub/);
    assert.match(lines, /最初のページを作る/);
    assert.match(lines, /2 場面/);
    assert.match(lines, /Google Chrome・Firefox/);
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
    assert.equal(shown.feature, "最初のページ");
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
      "# language: ja",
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
      feature: "ホーム",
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
    const titled = [{ title: "a" }, { title: "b" }, { title: "c" }];
    assert.equal(chapters(titled, [62, 5, 3], 4), "0:00 この動画について\n0:04 a\n1:06 b\n1:11 c");
  });

  it("wraps by width, where a Japanese character is twice as wide", () => {
    assert.equal(wrap("あいうえお", 4), "あい\nうえ\nお");
    assert.equal(wrap("abcdef", 4), "abcd\nef");
  });
});
