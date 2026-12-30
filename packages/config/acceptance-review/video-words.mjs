export const browsersOf = (scenes) => [
  ...new Set(scenes.flatMap(({ clips }) => clips.map(({ browser }) => browser))),
];
const featuresOf = (scenes) => [...new Set(scenes.map(({ feature }) => feature))];

// YouTube refuses angle brackets, and titles longer than 100 characters.
const clean = (text) => text.replaceAll(/[<>]/g, "");
export const cut = (text, length) => [...text].slice(0, length).join("");

export const videoTitle = (scenes) => {
  const end = `｜個人サイト profile-hub の動作確認（${browsersOf(scenes).length}つのブラウザで${scenes.length}場面）`;
  return `${cut(clean(featuresOf(scenes).join("、")), 100 - [...end].length)}${end}`;
};

export const videoDescription = ({ number, html_url: url }, scenes, chapterList) =>
  cut(
    clean(
      [
        "個人サイト「profile-hub」を作っている途中の動作確認です。",
        `「${featuresOf(scenes).join("、")}」ができたかどうかを、Playwright で自動操作して確かめ、${browsersOf(scenes).join("・")} の画面を 1 本に並べました。`,
        "左上に、確かめている場面と手順を日本語で出しています。映っているのは、テスト用に作ったデータです。",
        "",
        "▼ 場面",
        chapterList,
        "",
        "▼ 確かめる内容の一覧",
        "https://kishimin-ai-create.github.io/profile-hub/",
        `▼ この変更（#${number}）`,
        url,
      ].join("\n"),
    ),
    1600,
  );

export const introduction = (scenes) => [
  "個人サイト profile-hub の動作確認",
  ...featuresOf(scenes).slice(0, 4),
  `${browsersOf(scenes).join("・")} で ${scenes.length} 場面を自動で確かめます`,
];
