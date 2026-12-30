import { parseCriteria } from "../limits/gherkin.mjs";
import { titleOf } from "./criteria-page.mjs";
import { browsersOf } from "./video-words.mjs";

// Discord refuses longer messages.
const maximumLength = 2000;

/** One message: as many lines as fit between the head and the foot, then how many are left. */
const oneMessage = (head, lines, foot, unit) => {
  const messageWith = (count) => {
    const left = lines.length - count;
    const rest = left === 0 ? [] : [`- ほか ${left} ${unit}`];
    return [...head, ...lines.slice(0, count), ...rest, ...foot].join("\n");
  };
  const counts = Array.from({ length: lines.length + 1 }, (_, index) => lines.length - index);
  return messageWith(counts.find((count) => messageWith(count).length <= maximumLength) ?? 0);
};

export const criteriaMessage = (translations, page) => {
  const entries = [...translations.values()].map((text) => ({
    title: titleOf(text),
    count: parseCriteria(text).scenarios.length,
  }));
  const total = entries.reduce((sum, { count }) => sum + count, 0);
  return oneMessage(
    [
      "**profile-hub 受け入れ条件の資料**",
      `${entries.length} 件の作業、あわせて ${total} 場面です。くわしい内容は、この 1 ページにまとめてあります。`,
      page,
      "",
    ],
    entries
      .filter(({ count }) => count > 0)
      .map(({ title, count }) => `- ${title}（${count} 場面）`),
    [],
    "件",
  );
};

const nameOf = ({ title }) => title.split(" / ").slice(1).join(" / ");

/** Everything about the acceptance tests of a pull request, so that one comment is enough. */
export const reviewMessage = ({ number, html_url: url }, scenes, { page, video }) => {
  const features = [...new Set(scenes.map(({ feature }) => feature))];
  const passed = scenes.filter((scene) => scene.passed).length;
  return oneMessage(
    [
      `**profile-hub 受け入れテスト: ${features.join("、")}**`,
      `${browsersOf(scenes).join("・")} で動かしました。`,
      `成功 ${passed} ・ 失敗 ${scenes.length - passed}`,
      "",
    ],
    scenes.map((scene) => `- ${scene.passed ? "成功" : "失敗"}: ${nameOf(scene)}`),
    ["", `動画: ${video}`, `資料: <${page}>`, `変更 #${number}: <${url}>`],
    "場面",
  );
};
