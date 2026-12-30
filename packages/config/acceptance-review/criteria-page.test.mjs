import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { criteriaPage, parseCriteria, trustedIssues } from "./criteria-page.mjs";

const body = [
  "# 最初のページを作る",
  "## Acceptance criteria",
  "```gherkin",
  "# language: ja",
  "# en: Home",
  "機能: 最初のページ",
  "",
  "  # en: Open",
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
const criteria = (...lines) =>
  ["## Acceptance criteria", "```gherkin", "# language: ja", "機能: x", ...lines, "```"].join("\n");
const english =
  "## Acceptance criteria\n```gherkin\nFeature: Home\nScenario: Open\nWhen opened\n```";
const issue = { number: 7, title: "Home", state: "open", html_url: "https://x/7", body: english };
const translations = new Map([[7, body]]);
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
        feature: "最初のページ",
        name: "開く",
        key: "Home / Open",
        steps: [
          { keyword: "もし", text: "<ページ> を開く" },
          { keyword: "ならば", text: "表示される" },
        ],
        examples: [["ページ"], ["入口"], ["<b>趣味</b>"]],
      },
      {
        feature: "最初のページ",
        name: "戻る",
        key: undefined,
        steps: [
          { keyword: "前提", text: "開いている" },
          { keyword: "かつ", text: "読み終えている" },
        ],
        examples: [],
      },
    ]);
  });

  it("puts the background in front of every scenario", () => {
    const text = criteria("背景:", "前提 a", "シナリオ: 1", "もし b", "シナリオ: 2", "もし c");
    const { scenarios } = parseCriteria(text);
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
});

describe("issues that may appear", () => {
  const by = (number, association) => ({ number, author_association: association });

  it("takes those of people who have worked on the repository", () => {
    // GitHub shows Actions a member whose membership is private as a contributor.
    const issues = [by(1, "MEMBER"), by(2, "CONTRIBUTOR"), by(3, "NONE")];
    assert.deepEqual(
      trustedIssues(issues, new Map()).map(({ number }) => number),
      [1, 2],
    );
  });

  it("takes any issue whose Japanese is in the repository", () => {
    assert.equal(trustedIssues([by(7, "NONE")], translations).length, 1);
  });

  it("leaves out pull requests", () => {
    assert.deepEqual(trustedIssues([{ ...by(7, "MEMBER"), pull_request: {} }], translations), []);
  });
});

describe("the page of criteria", () => {
  const page = criteriaPage([issue, epic], translations);

  it("shows each issue under the group of the epic, with a link and an anchor", () => {
    assert.match(page, /公開サイト[\s\S]*id="issue-7"[\s\S]*最初のページを作る/);
    assert.match(page, /href="https:\/\/x\/7"/);
  });

  it("shows every acceptance test with its steps before the work", () => {
    const [tests, work] = page.split("作業ごとに、開発で確かめること");
    assert.match(tests, /<h3>開く<\/h3>[\s\S]*表示される[\s\S]*<h3>戻る<\/h3>/);
    assert.doesNotMatch(work, /表示される/);
  });

  it("links each test and its work to each other", () => {
    assert.match(page, /id="test-1"[\s\S]*href="#issue-7"/);
    assert.match(page, /id="issue-7"[\s\S]*href="#test-1"[\s\S]*href="#test-2"/);
  });

  it("keeps the checks of the work closed", () => {
    assert.match(page, /<details><summary>開発で確かめること（2）/);
  });

  it("shows text from GitHub as text", () => {
    assert.doesNotMatch(page, /<b>趣味/);
    assert.match(page, /&lt;b&gt;趣味/);
  });

  it("marks what follows a result as a result, but not what follows a condition", () => {
    const steps = ["前提 b", "かつ c", "ならば d", "かつ e", "もし f", "かつ g"];
    const marked = criteriaPage([issue], new Map([[7, criteria("シナリオ: a", ...steps)]]));
    const results = [...marked.matchAll(/class="then"><dt>[^<]+<\/dt><dd>(\w)/g)];
    assert.deepEqual(
      results.map(([, text]) => text),
      ["d", "e"],
    );
  });

  it("shows the English of an issue without a translation, and says so", () => {
    const untranslated = criteriaPage([issue], new Map());
    assert.match(untranslated, /Open/);
    assert.match(untranslated, /日本語訳がまだありません/);
    assert.doesNotMatch(page, /日本語訳がまだありません/);
  });

  it("still shows the others when one issue cannot be read, and says so there", () => {
    const text = "## Acceptance criteria\n```gherkin\nFeature: A\nScenario: b\nWhen c\nWhat\n```";
    const broken = { ...issue, number: 8, body: `${text}\n## Engineering checks\n- [ ] kept` };
    const [others, unreadable] = criteriaPage([issue, broken], translations).split('id="issue-8"');
    assert.match(others, /id="issue-7"/);
    assert.doesNotMatch(others, /読み取れません/);
    assert.match(unreadable, /受け入れ条件を読み取れません[\s\S]*kept/);
  });

  it("leaves out an issue that has nothing to accept", () => {
    assert.doesNotMatch(
      criteriaPage([{ ...issue, number: 8, body: "text" }], translations),
      /issue-8/,
    );
  });

  it("loads nothing from other servers", () => {
    assert.doesNotMatch(page, /<(script|link|img)[^>]+(src|href)=/);
  });
});
