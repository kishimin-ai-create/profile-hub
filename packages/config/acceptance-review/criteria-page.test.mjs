import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { criteriaPage, japaneseTitle, parseCriteria } from "./criteria-page.mjs";
import { criteriaMessages } from "./messages.mjs";

const body = [
  "<!-- title-ja: 最初のページを作る -->",
  "## Acceptance criteria",
  "```gherkin",
  "# language: ja",
  "機能: 最初のページ",
  "",
  "  シナリオアウトライン: 開く",
  "    もし <ページ> を開く",
  "    ならば 表示される",
  "",
  "    例:",
  "      | ページ |",
  "      | 入口 |",
  "      | <b>趣味</b> |",
  "",
  "  シナリオ: 戻る",
  "    前提 開いている",
  "    かつ 読み終えている",
  "```",
  "## Engineering checks",
  "- [ ] 幅が狭くても崩れない",
  "- [x] `lint` が通る",
  "## Notes",
  "- not a check",
].join("\r\n");
const issue = { number: 7, title: "Home", state: "open", html_url: "https://x/7", body };
const epic = {
  number: 1,
  title: "Epic",
  state: "open",
  html_url: "https://x/1",
  body: "### public-web\n- [ ] #7 Home\n### Design\n- [ ] #9 Colours",
};

describe("reading criteria", () => {
  it("reads scenarios with their steps and examples", () => {
    assert.deepEqual(parseCriteria(body).scenarios, [
      {
        name: "開く",
        steps: [
          { keyword: "もし", text: "<ページ> を開く" },
          { keyword: "ならば", text: "表示される" },
        ],
        examples: [["ページ"], ["入口"], ["<b>趣味</b>"]],
      },
      {
        name: "戻る",
        steps: [
          { keyword: "前提", text: "開いている" },
          { keyword: "かつ", text: "読み終えている" },
        ],
        examples: [],
      },
    ]);
  });

  it("puts the background in front of every scenario", () => {
    const text = "背景:\n前提 a\nシナリオ: 1\nもし b\nシナリオ: 2\nもし c";
    const { scenarios } = parseCriteria(`## Acceptance criteria\n${text}`);
    assert.deepEqual(
      scenarios.map(({ steps }) => steps.map((step) => step.text)),
      [
        ["a", "b"],
        ["a", "c"],
      ],
    );
  });

  it("reads the engineering checks and whether they are done", () => {
    assert.deepEqual(parseCriteria(body).checks, [
      { text: "幅が狭くても崩れない", done: false },
      { text: "`lint` が通る", done: true },
    ]);
  });

  it("finds nothing in an issue without either section", () => {
    assert.deepEqual(parseCriteria(null), { scenarios: [], checks: [] });
  });

  it("prefers the Japanese title, then the feature, then the title", () => {
    assert.equal(japaneseTitle(issue), "最初のページを作る");
    assert.equal(japaneseTitle({ ...issue, body: body.replace(/<!--.*-->/, "") }), "最初のページ");
    assert.equal(japaneseTitle({ ...issue, body: null }), "Home");
  });
});

describe("the page of criteria", () => {
  const page = criteriaPage([issue, epic]);

  it("shows each issue under the group of the epic, with a link and an anchor", () => {
    assert.match(page, /公開サイト[\s\S]*id="issue-7"[\s\S]*最初のページを作る/);
    assert.match(page, /href="https:\/\/x\/7"/);
  });

  it("shows text from GitHub as text", () => {
    assert.doesNotMatch(page, /<b>趣味/);
    assert.match(page, /&lt;b&gt;趣味/);
  });

  it("marks what follows a result as a result, but not what follows a condition", () => {
    const steps = "シナリオ: a\n前提 b\nかつ c\nならば d\nかつ e\nもし f\nかつ g";
    const marked = criteriaPage([{ ...issue, body: `## Acceptance criteria\n${steps}` }]);
    const results = [...marked.matchAll(/class="then"><dt>[^<]+<\/dt><dd>(\w)/g)];
    assert.deepEqual(
      results.map(([, text]) => text),
      ["d", "e"],
    );
  });

  it("leaves out an issue that has nothing to accept", () => {
    assert.doesNotMatch(criteriaPage([{ ...issue, number: 8, body: "text" }]), /issue-8/);
  });

  it("loads nothing from other servers", () => {
    assert.doesNotMatch(page, /<(script|link|img)[^>]+(src|href)=/);
  });
});

describe("the message in Discord", () => {
  it("names the issue in Japanese and links to its place on the page", () => {
    const [message] = criteriaMessages(issue, "https://o.github.io/r/");
    assert.match(message, /#7 最初のページを作る/);
    assert.match(message, /https:\/\/o\.github\.io\/r\/#issue-7/);
  });
});
