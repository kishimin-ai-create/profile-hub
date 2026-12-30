import { parseCriteria, scenariosIn } from "../limits/gherkin.mjs";
import { titleOf } from "./criteria-page.mjs";

// Discord refuses longer messages.
const maximumLength = 2000;

const cut = (line, limit) => line.match(new RegExp(`.{1,${limit}}`, "gsu")) ?? [""];

/** Splits between lines, and closes and reopens a code block that it splits. */
export const splitMessage = (text, limit = maximumLength) => {
  const parts = [];
  const current = { lines: [], fence: "" };
  const closing = () => (current.fence === "" ? "" : "\n```");
  const lengthWith = (line) => [...current.lines, line].join("\n").length + closing().length;

  // A cut line still needs room for the fences around it.
  const room = text.includes("```") ? limit - 20 : limit;

  for (const line of text.split("\n").flatMap((each) => cut(each, room))) {
    const isFence = line.startsWith("```");
    const closes = isFence && current.fence !== "";
    const length = closes ? [...current.lines, line].join("\n").length : lengthWith(line);
    if (length > limit && current.lines.length > 0) {
      parts.push(current.lines.join("\n") + closing());
      current.lines = current.fence === "" ? [] : [current.fence];
    }
    current.lines.push(line);
    if (isFence) {
      current.fence = closes ? "" : line;
    }
  }
  return [...parts, current.lines.join("\n")];
};

const heading = (kind, { number, title, html_url: url }) =>
  `**profile-hub ${kind} #${number} ${title}**\n<${url}>`;

/** The names of the scenarios. The page has their steps, which are hard to read in a chat. */
export const criteriaMessages = (number, translation, page) => {
  const names = parseCriteria(translation).scenarios.map(({ name }) => `- ${name}`);
  const title = `**受け入れ条件 #${number} ${titleOf(translation)}**`;
  return names.length === 0
    ? []
    : splitMessage([title, ...names, `くわしく見る: <${page}#issue-${number}>`].join("\n"));
};

const scenarioText = ({ name, steps, examples }, note = "") =>
  [
    `**${name}**${note}`,
    ...steps.map(({ keyword, text }) => `> ${keyword} ${text}`),
    ...(examples.length > 1
      ? [
          `> 例: ${examples
            .slice(1)
            .map((row) => row.join("・"))
            .join("、")}`,
        ]
      : []),
  ].join("\n");

/** The scenarios of the features of a pull request, in Japanese as far as they are translated. */
export const featureMessages = (pullRequest, features, translated) =>
  splitMessage(
    [
      heading("受け入れテスト PR", pullRequest),
      ...features
        .flatMap((text) => scenariosIn(text))
        .map((scenario) =>
          translated.has(scenario.key)
            ? scenarioText(translated.get(scenario.key))
            : scenarioText(scenario, "（日本語訳がありません）"),
        ),
    ].join("\n\n"),
  );

export const videoMessages = (pullRequest, scenes, where) => {
  const failed = scenes.filter(({ passed }) => !passed).length;
  const result = `シナリオ ${scenes.length} 件中 ${failed} 件が失敗`;
  return splitMessage(`${heading("受け入れテストの動画 PR", pullRequest)}\n${result}\n${where}`);
};
