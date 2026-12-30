import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { acceptanceProblems } from "./acceptance-size.mjs";
import { agreementProblems } from "./agreed-tests.mjs";
import { criteriaGherkin } from "./gherkin.mjs";
import { countCriteria, criteriaProblems, translationProblems } from "./issue-criteria.mjs";

const scenario = (index) => `  シナリオ: ${index} つ目\n    前提 a\n    もし b\n    ならば c`;
const issue = (count, number = 1) => ({
  number,
  body: [
    "## Problem",
    "- [ ] not a criterion",
    "## Acceptance criteria",
    "```gherkin",
    "# language: ja",
    "機能: 例",
    ...Array.from({ length: count }, (_, index) => scenario(index + 1)),
    "```",
    "## Engineering checks",
    "- [ ] lint passes",
  ].join("\r\n"),
});

describe("acceptance criteria of an issue", () => {
  it("counts the scenarios of its section only", () => {
    assert.equal(countCriteria(issue(3).body), 3);
  });

  it("counts English scenarios and outlines, but not their examples", () => {
    const body =
      "## Acceptance criteria\n Scenario: a\n Scenario Outline: b\n Examples:\n  | x |\n シナリオアウトライン: c";
    assert.equal(countCriteria(body), 3);
  });

  it("finds none without the section or the body", () => {
    assert.equal(countCriteria("シナリオ: a"), 0);
    assert.equal(countCriteria(null), 0);
  });

  it("accepts seven scenarios and names the issue that has more", () => {
    assert.deepEqual(criteriaProblems([issue(7)]), []);
    const [problem, ...others] = criteriaProblems([issue(7), issue(8, 42)]);
    assert.match(problem, /#42 .*8/);
    assert.deepEqual(others, []);
  });

  it("rejects criteria that are a list instead of scenarios", () => {
    const [problem] = criteriaProblems([
      { number: 5, body: "## Acceptance criteria\n- [ ] the page opens" },
    ]);
    assert.match(problem, /#5 .*Gherkin/);
  });

  it("accepts an issue without behaviour to accept", () => {
    assert.deepEqual(criteriaProblems([{ number: 6, body: "## Engineering checks\n- [ ] a" }]), []);
  });
});

describe("translation of the criteria", () => {
  const english = {
    number: 7,
    body: "## Acceptance criteria\nFeature: Home\nScenario: Open\nWhen a\nScenario: Close\nWhen b",
  };
  const japanese = (...names) =>
    [
      "## Acceptance criteria",
      "```gherkin",
      "# en: Home",
      "機能: 最初",
      ...names.flatMap((name) => [`# en: ${name}`, "シナリオ: 場面", "もし x"]),
      "```",
    ].join("\n");

  it("accepts a translation of every scenario", () => {
    assert.deepEqual(translationProblems([english], new Map([[7, japanese("Open", "Close")]])), []);
  });

  it("names the scenario that has no translation", () => {
    const [problem] = translationProblems([english], new Map([[7, japanese("Open")]]));
    assert.match(problem, /#7.*Home \/ Close/);
  });

  it("names a translation whose scenario is gone", () => {
    const [problem] = translationProblems(
      [english],
      new Map([[7, japanese("Open", "Close", "Old")]]),
    );
    assert.match(problem, /#7.*Home \/ Old/);
  });

  it("names a scenario that is translated twice", () => {
    const twice = new Map([[7, japanese("Open", "Close", "Open")]]);
    assert.match(translationProblems([english], twice).join(), /#7.*Home \/ Open.*2/);
  });

  it("names a translation that outlived the last scenario of its issue", () => {
    const [problem] = translationProblems(
      [{ number: 7, body: "text" }],
      new Map([[7, japanese("Open")]]),
    );
    assert.match(problem, /#7.*Home \/ Open/);
  });

  it("asks nothing of an issue without scenarios", () => {
    assert.deepEqual(translationProblems([{ number: 8, body: "text" }], new Map()), []);
  });
});

describe("size of the acceptance tests", () => {
  const test = { path: "acceptance/features/a.feature", lines: 100 };

  it("accepts as much support code as test code", () => {
    assert.deepEqual(acceptanceProblems([test, { path: "acceptance/stub.ts", lines: 100 }]), []);
  });

  it("rejects more support code than test code", () => {
    const [problem] = acceptanceProblems([test, { path: "acceptance/stub.ts", lines: 101 }]);
    assert.match(problem, /101.*100/);
  });

  it("counts features and their steps as tests", () => {
    const files = [
      { path: "acceptance/features/home.feature", lines: 5 },
      { path: "acceptance/steps/home.ts", lines: 5 },
      { path: "acceptance/support/server.ts", lines: 10 },
    ];
    assert.deepEqual(acceptanceProblems(files), []);
  });

  it("rejects a new acceptance test that is not written in Gherkin", () => {
    const [problem] = acceptanceProblems([{ path: "acceptance/b.spec.ts", lines: 1 }]);
    assert.match(problem, /b\.spec\.ts.*Gherkin/);
  });
});

describe("acceptance tests agreed with the owner", () => {
  const agreed = [{ key: "A / b", steps: ["When c", "Then d"] }];
  const feature = (...lines) => ["Feature: A", "  Scenario: b", ...lines].join("\n");
  const problemsIn = (text) => agreementProblems([{ name: "Issue #1", text }], agreed);

  it("accepts an agreed test, and text without any", () => {
    assert.deepEqual(problemsIn(feature("When c", "Then d")), []);
    assert.deepEqual(problemsIn(""), []);
  });

  it("rejects a test nobody agreed on", () => {
    const [problem] = problemsIn("Feature: A\n  Scenario: other\n  When c\n  Then d");
    assert.match(problem, /Issue #1 .*"A \/ other".*owner/);
  });

  it("rejects a step added to, taken from or changed in an agreed test", () => {
    const changed = [["When c", "Then d", "And e"], ["When c"], ["When c", "Then x"]];
    assert.deepEqual(
      changed.map((steps) => problemsIn(feature(...steps)).length),
      [1, 1, 1],
    );
  });

  it("rejects every line that is not part of an agreed test", () => {
    const extras = [
      "    * e",
      "  Example: e",
      "  @skip",
      "  Rule: e",
      "    | e |",
      '    """',
      "    ```",
    ];
    assert.deepEqual(
      extras.map((extra) => problemsIn(feature("When c", "Then d", extra)).length > 0),
      extras.map(() => true),
    );
  });

  it("accepts comments and blank lines", () => {
    assert.deepEqual(problemsIn(feature("# why", "When c", "", "Then d")), []);
  });

  it("takes the criteria of an issue out of their code block, and only out of that", () => {
    const body = (text) => `## Acceptance criteria\r\n\r\n\`\`\`gherkin\r\n${text}\r\n\`\`\`\r\n`;
    assert.deepEqual(problemsIn(criteriaGherkin(body(feature("When c", "Then d")))), []);
    const hidden = body(feature("When c", "```", "Then d", "```"));
    assert.equal(problemsIn(criteriaGherkin(hidden)).length > 0, true);
    assert.equal(criteriaGherkin("## Problem"), "");
  });

  it("rejects an agreed test that is written twice", () => {
    const text = feature("When c", "Then d");
    const [problem, ...others] = agreementProblems(
      [
        { name: "a.feature", text },
        { name: "b.feature", text },
      ],
      agreed,
    );
    assert.match(problem, /b\.feature .*again/);
    assert.deepEqual(others, []);
  });

  it("holds exactly the tests the owner agreed on", async () => {
    const { agreedTests } = await import("./agreed-tests.mjs");
    assert.deepEqual(
      agreedTests.map(({ key }) => key.split(" / ")[1]),
      [
        "A visitor looks around the public site without signing in",
        "A changed profile appears on the public site",
        "The public site is readable without JavaScript",
      ],
    );
  });
});
