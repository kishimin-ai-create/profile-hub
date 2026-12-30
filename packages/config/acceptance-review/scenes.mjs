const specsIn = (suite, titles) => [
  ...(suite.specs ?? []).map((spec) => ({ ...spec, title: [...titles, spec.title].join(" / ") })),
  ...(suite.suites ?? []).flatMap((child) => specsIn(child, [...titles, child.title])),
];

const sceneOf = ({ title, tests }) => {
  const runs = tests.map(({ projectName, results }) => ({ projectName, ...results.at(-1) }));
  return {
    feature: title.split(" / ")[0],
    title,
    steps: (runs[0].steps ?? []).map((step) => step.title),
    passed: runs.every(({ status }) => status === "passed"),
    clips: runs.flatMap(({ projectName, attachments }) =>
      attachments
        .filter(({ name }) => name === "video")
        .map(({ path }) => ({ browser: projectName, path })),
    ),
  };
};

// Playwright lists a scenario once for every browser.
const mergeBrowsers = (specs) =>
  Object.values(Object.groupBy(specs, ({ title }) => title)).map((same) => ({
    title: same[0].title,
    tests: same.flatMap(({ tests }) => tests),
  }));

/** Turns Playwright's JSON report into one scene per scenario, with a clip per browser. */
export const scenesOf = ({ suites }, features) =>
  suites
    .filter(({ file }) => {
      const source = file.replaceAll("\\", "/").replace(/\.spec\.js$/, "");
      return features === undefined || features.some((feature) => feature.endsWith(source));
    })
    .flatMap((suite) => mergeBrowsers(specsIn(suite, [])))
    .map(sceneOf);

/** Puts the values of one row of the examples into a step. */
const withValues = (text, [names = [], ...rows], example) =>
  names.reduce(
    (result, name, column) =>
      result.replaceAll(`<${name}>`, () => rows[example - 1]?.[column] ?? `<${name}>`),
    text,
  );

/** Shows a scene in Japanese, with the number of the example if it is one of an outline. */
export const inJapanese = (scene, translated) => {
  const [, key, example] = /^(.*?)(?: \/ Example #(\d+))?$/.exec(scene.title);
  const scenario = translated.get(key);
  return scenario === undefined
    ? scene
    : {
        ...scene,
        feature: scenario.feature,
        title: `${scenario.feature} / ${scenario.name}${example ? `（${example}）` : ""}`,
        steps: scenario.steps.map(
          ({ keyword, text }) => `${keyword} ${withValues(text, scenario.examples, example)}`,
        ),
      };
};

const clock = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Where each scene starts, after an introduction of the given length. */
export const chapters = (scenes, durations, introductionSeconds) =>
  [
    "0:00 この動画について",
    ...scenes.map(({ title }, index) => {
      const before = durations.slice(0, index).reduce((sum, duration) => sum + duration, 0);
      return `${clock(introductionSeconds + before)} ${title}`;
    }),
  ].join("\n");

const widthOf = (character) => (character.codePointAt(0) <= 0xff ? 1 : 2);

/** Breaks a line at a width, where a Japanese character is twice as wide as a Latin one. */
export const wrap = (text, width) => {
  const lines = [""];
  for (const character of text) {
    const used = [...lines.at(-1)].reduce((sum, each) => sum + widthOf(each), 0);
    if (used + widthOf(character) > width) {
      lines.push("");
    }
    lines[lines.length - 1] += character;
  }
  return lines.join("\n");
};
