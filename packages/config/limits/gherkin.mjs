export const criteriaSection = (body) => {
  const lines = (body ?? "").split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{2,3} +acceptance criteria\s*$/i.test(line));
  if (start === -1) {
    return "";
  }
  const level = lines[start].indexOf(" ");
  const section = lines.slice(start + 1);
  const isNextSection = (line) => /^#+ /.test(line) && line.indexOf(" ") <= level;
  // `# language: ja` inside the code block looks like a heading.
  const fences = (index) => section.slice(0, index).filter((line) => /^\s*```/.test(line)).length;
  const end = section.findIndex((line, index) => isNextSection(line) && fences(index) % 2 === 0);
  return section
    .slice(0, end === -1 ? undefined : end)
    .join("\n")
    .trim();
};

const keywords = /^\s*(前提|もし|ならば|かつ|しかし|ただし|但し|Given|When|Then|And|But)\s*(.+)$/;
const scenarioLine =
  /^\s*(?:シナリオ(?:アウトライン|テンプレート|テンプレ)?|Scenario(?: Outline| Template)?):\s*(.+)$/;
const featureLine = /^\s*(?:機能|フィーチャ|Feature):\s*(.+)$/;
// A translation names what it translates in the line above.
const englishLine = /^\s*# en: *(.+)$/;
const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

/**
 * Reads the scenarios of a feature. `key` names a scenario in English, so that a translation and
 * its original have the same one. A translation that does not name its original has none.
 */
export const scenariosIn = (text) => {
  const scenarios = [];
  // Steps before the first scenario are the background, which holds for all of them.
  const background = [];
  const feature = { name: "", key: undefined };
  const above = { english: undefined };
  const keyOf = (name) => above.english ?? (/^[\x20-\x7e]+$/.test(name) ? name : undefined);
  for (const line of text.replaceAll("\r", "").split("\n")) {
    const name = scenarioLine.exec(line)?.[1];
    const step = keywords.exec(line);
    if (featureLine.test(line)) {
      feature.name = featureLine.exec(line)[1];
      feature.key = keyOf(feature.name);
    } else if (name) {
      const key = keyOf(name);
      scenarios.push({
        feature: feature.name,
        name,
        key: feature.key && key && `${feature.key} / ${key}`,
        steps: [...background],
        examples: [],
      });
    } else if (step) {
      (scenarios.at(-1)?.steps ?? background).push({ keyword: step[1], text: step[2] });
    } else if (/^\s*\|/.test(line)) {
      scenarios.at(-1)?.examples.push(cells(line));
    }
    above.english = englishLine.exec(line)?.[1];
  }
  return scenarios;
};

const checksIn = (body) => {
  const [, section = ""] =
    /^## Engineering checks *\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body) ?? [];
  return [...section.matchAll(/^\s*[-*] \[([ xX])\] (.+)$/gm)].map(([, mark, text]) => ({
    text,
    done: mark !== " ",
  }));
};

export const parseCriteria = (body) => {
  const text = (body ?? "").replaceAll("\r", "");
  return { scenarios: scenariosIn(criteriaSection(text)), checks: checksIn(text) };
};
