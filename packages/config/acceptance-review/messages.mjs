import { criteriaSection } from "../limits/issue-criteria.mjs";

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

export const criteriaMessages = (issue) => {
  const criteria = criteriaSection(issue.body);
  return criteria === "" ? [] : splitMessage(`${heading("受け入れ条件", issue)}\n${criteria}`);
};

export const featureMessages = (pullRequest, features) =>
  splitMessage(
    [
      heading("受け入れテスト PR", pullRequest),
      ...features.map(({ path, text }) => `\`${path}\`\n\`\`\`gherkin\n${text.trim()}\n\`\`\``),
    ].join("\n"),
  );

export const videoMessages = (pullRequest, scenes, where) => {
  const failed = scenes.filter(({ passed }) => !passed).length;
  const result = `シナリオ ${scenes.length} 件中 ${failed} 件が失敗`;
  return splitMessage(`${heading("受け入れテストの動画 PR", pullRequest)}\n${result}\n${where}`);
};
