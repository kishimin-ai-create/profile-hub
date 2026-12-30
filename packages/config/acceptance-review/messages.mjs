import { parseCriteria } from "../limits/gherkin.mjs";
import { RECORDING_CHANGES, RECORDING_OK } from "./recording-gate.mjs";
import { browsersOf, cut } from "./video-words.mjs";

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
  const tests = [...translations.values()].flatMap((text) => parseCriteria(text).scenarios);
  return oneMessage(
    [
      "**profile-hub 受け入れ条件の資料**",
      `受け入れテストは ${tests.length} 本、作業は ${translations.size} 件です。くわしい内容は、この 1 ページにまとめてあります。`,
      page,
      "",
    ],
    tests.map(({ name }) => `- ${name}`),
    [],
    "本",
  );
};

const nameOf = ({ title }) => title.split(" / ").slice(1).join(" / ");

/** Everything about the acceptance tests of a pull request, so that one comment is enough. */
export const reviewMessage = (
  { number, html_url: url },
  scenes,
  { page, video, waits = false },
) => {
  const features = [...new Set(scenes.map(({ feature }) => feature))];
  const passed = scenes.filter((scene) => scene.passed).length;
  const answer = `マージの前に: この動画を見て、問題が無ければラベル「${RECORDING_OK}」、直してほしいときは「${RECORDING_CHANGES}」を、下の変更のページで付けてください。`;
  return oneMessage(
    [
      `**profile-hub 受け入れテスト: ${cut(features.join("、"), 500)}**`,
      `${browsersOf(scenes).join("・")} で動かしました。`,
      `成功 ${passed} ・ 失敗 ${scenes.length - passed}`,
      "",
    ],
    scenes.map((scene) => `- ${scene.passed ? "成功" : "失敗"}: ${nameOf(scene)}`),
    [
      "",
      ...(waits ? [answer] : []),
      `動画: ${video}`,
      `資料: <${page}>`,
      `変更 #${number}: <${url}>`,
    ],
    "場面",
  );
};
