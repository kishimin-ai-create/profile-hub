import { scenariosIn } from "./gherkin.mjs";

/**
 * The only acceptance tests of profile-hub, word for word as the owner agreed on 2026-12-30.
 * Nobody but the owner adds, removes or changes one, whatever an issue or a review asks for.
 */
export const agreedTests = [
  {
    key: "Implement the hobby contact page / A visitor looks around the public site without signing in",
    steps: [
      "Given a profile, skills, contacts, favourites and projects of both sections are registered",
      "When the Engineering page is opened",
      "Then the profile, the skills and the links are shown",
      "And the Engineering projects are shown",
      "And no Hobby project is shown",
      "When the Hobby page is opened",
      "Then the name, description and link of each favourite are shown",
      "And the Hobby projects are shown",
      "And no Engineering project is shown",
      "When X is chosen on the Hobby contact page",
      "Then its registered destination opens",
    ],
  },
  {
    key: "Implement the engineering page / A changed profile appears on the public site",
    steps: [
      "Given the login screen of the admin site is open",
      "When the administrator signs in with the correct email address and password",
      "Then the dashboard is shown",
      "When they change the introduction on the Profile screen and save it",
      "And the Engineering page of the public site is opened",
      "Then the new introduction is shown",
    ],
  },
  {
    key: "Implement SEO for the public site (prerendering, metadata, OGP, sitemap) / The public site is readable without JavaScript",
    steps: [
      "Given JavaScript is switched off in the browser",
      "When the home page is opened",
      "Then its content is shown",
      "When the Engineering page is opened",
      "Then its content is shown",
      "When the Engineering contact page is opened",
      "Then its content is shown",
      "When the Hobby page is opened",
      "Then its content is shown",
      "When the Hobby contact page is opened",
      "Then its content is shown",
    ],
  },
];

const linesOf = ({ steps }) => steps.map(({ keyword, text }) => `${keyword} ${text}`);
const isSame = (scenario, { steps }) =>
  scenario.examples.length === 0 && linesOf(scenario).join("\n") === steps.join("\n");

const problemOf = ({ name, scenario, isRepeated }, agreed) => {
  const test = agreed.find(({ key }) => key === scenario.key);
  if (test === undefined) {
    return `${name} has "${scenario.key ?? scenario.name}", which the owner has not agreed on. Check it with an ordinary test instead.`;
  }
  if (isRepeated) {
    return `${name} has "${scenario.key}" again. Write each agreed test once.`;
  }
  return isSame(scenario, test)
    ? undefined
    : `${name} changes the steps of "${scenario.key}", which only the owner may do.`;
};

// Gherkin has more ways to add or skip a step (`*`, `Example:`, `@skip`), so only this is allowed.
const allowedLine = /^\s*($|#|```|(Feature|Scenario): |(Given|When|Then|And) )/;
const unknownLines = ({ name, text }) =>
  text
    .split(/\r?\n/)
    .filter((line) => !allowedLine.test(line))
    .map((line) => `${name} has a line that is no part of an agreed test: "${line.trim()}"`);

const scenarioProblems = (sources, agreed) =>
  sources
    .flatMap(({ name, text }) => scenariosIn(text).map((scenario) => ({ name, scenario })))
    .map((each, index, all) => ({
      ...each,
      isRepeated: all.slice(0, index).some(({ scenario }) => scenario.key === each.scenario.key),
    }))
    .map((each) => problemOf(each, agreed))
    .filter((problem) => problem !== undefined);

/** `sources` are the criteria of issues and feature files, each with a name and its text. */
export const agreementProblems = (sources, agreed = agreedTests) => [
  ...sources.flatMap(unknownLines),
  ...scenarioProblems(sources, agreed),
];
