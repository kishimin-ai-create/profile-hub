import { AstBuilder, GherkinClassicTokenMatcher, Parser } from "@cucumber/gherkin";
import { IdGenerator } from "@cucumber/messages";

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

/** The Gherkin of an issue, without the code block around it. */
export const criteriaGherkin = (body) =>
  /^```gherkin\n([\s\S]*)\n```$/.exec(criteriaSection(body))?.[1] ?? "";

/** Throws with the line and the reason when the text is no Gherkin. */
export const parseGherkin = (text) =>
  new Parser(new AstBuilder(IdGenerator.incrementing()), new GherkinClassicTokenMatcher()).parse(
    text,
  );

/** Scenarios with the steps of the backgrounds that hold for them. */
const withBackground = (children, inherited = []) => {
  const background = [...inherited, ...children.flatMap((child) => child.background?.steps ?? [])];
  return children.flatMap(({ scenario, rule }) => {
    if (rule) {
      return withBackground(rule.children, background);
    }
    return scenario ? [{ ...scenario, steps: [...background, ...scenario.steps] }] : [];
  });
};

/**
 * Reads the scenarios of a feature. `key` names a scenario in English, so that a translation and
 * its original have the same one. A translation that does not name its original has none.
 */
export const scenariosIn = (text) => {
  const { feature, comments } = parseGherkin(text);
  // A translation names what it translates in the line above.
  const keyOf = ({ name, location }) => {
    const above = comments.find((comment) => comment.location.line === location.line - 1);
    const english = /^\s*# en: *(.+)$/.exec(above?.text ?? "")?.[1];
    return english ?? (/^[\x20-\x7e]+$/.test(name) ? name : undefined);
  };
  const scenarios = feature ? withBackground(feature.children) : [];
  return scenarios.map((scenario) => {
    const keys = [keyOf(feature), keyOf(scenario)];
    return {
      feature: feature.name,
      name: scenario.name,
      key: keys.includes(undefined) ? undefined : keys.join(" / "),
      steps: scenario.steps.map((step) => ({ keyword: step.keyword.trim(), text: step.text })),
      examples: scenario.examples
        .flatMap(({ tableHeader, tableBody }) => (tableHeader ? [tableHeader, ...tableBody] : []))
        .map(({ cells }) => cells.map(({ value }) => value)),
    };
  });
};

export const checksIn = (body) => {
  const [, section = ""] =
    /^## Engineering checks *\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body) ?? [];
  return [...section.matchAll(/^\s*[-*] \[([ xX])\] (.+)$/gm)].map(([, mark, text]) => ({
    text,
    done: mark !== " ",
  }));
};

export const parseCriteria = (body) => {
  const text = (body ?? "").replaceAll("\r", "");
  return { scenarios: scenariosIn(criteriaGherkin(text)), checks: checksIn(text) };
};
