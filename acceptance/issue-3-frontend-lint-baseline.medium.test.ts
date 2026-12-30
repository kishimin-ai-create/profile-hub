import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readdirSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/**
 * Acceptance tests for issue #3: the frontend lint baseline shared by both
 * applications. Everything is observed from the outside, by running the real
 * commands against the real application configuration.
 *
 * Type-aware linting only accepts files that belong to the application's
 * TypeScript project, so the violations have to be written under `src/`.
 */
const repositoryRoot = resolve(import.meta.dir, "..");
const applications = ["public-web", "admin-web"] as const;
type Application = (typeof applications)[number];

const commandTimeout = 120_000;

/** Marks every fixture, so leftovers of an interrupted run can be recognised. */
const fixtureMarker = "at-issue-3-";
const fixtureName = `${fixtureMarker}${process.pid}`;

type CommandResult = { exitCode: number; stdout: string; stderr: string };
type LintMessage = { ruleId: string | null; severity: number; message: string; fatal?: boolean };
type LintResult = { filePath: string; messages: LintMessage[] };

const errorSeverity = 2;

const run = async (cwd: string, args: string[]): Promise<CommandResult> => {
  const { FORCE_COLOR: _forceColor, ...environment } = process.env;
  const child = Bun.spawn([process.execPath, "run", ...args], {
    cwd,
    env: { ...environment, NO_COLOR: "1" },
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  return { exitCode, stdout, stderr };
};

/** Fails with the command's own output, which a bare exit code would hide. */
const expectSuccess = ({ exitCode, stdout, stderr }: CommandResult) => {
  if (exitCode !== 0) {
    throw new Error(`Expected exit code 0 but received ${exitCode}.\n${stdout}\n${stderr}`);
  }
};

const applicationDirectory = (application: Application) =>
  join(repositoryRoot, "apps", application);

const writeFixtures = (application: Application, fixtures: Record<string, string>) => {
  for (const [path, code] of Object.entries(fixtures)) {
    const file = join(applicationDirectory(application), path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, code);
  }
};

/** Removes every fixture, then any layer directory that existed only for them. */
const removeFixtures = (application: Application) => {
  for (const layer of ["components", "features", "tests", "utils"]) {
    const directory = join(applicationDirectory(application), "src", layer);
    if (!existsSync(directory)) {
      continue;
    }
    for (const entry of readdirSync(directory)) {
      if (entry.startsWith(fixtureMarker)) {
        rmSync(join(directory, entry), { recursive: true, force: true });
      }
    }
    if (readdirSync(directory).length === 0) {
      rmdirSync(directory);
    }
  }
};

const removeAllFixtures = () => {
  applications.forEach(removeFixtures);
};

const component = (name: string) => `src/components/${fixtureName}-${name}.tsx`;
const utility = (name: string) => `src/utils/${fixtureName}-${name}.ts`;
const feature = (name: string) => `src/features/${fixtureName}-${name}/index.ts`;
const testFile = (name: string) => `src/tests/${fixtureName}-${name}.small.test.ts`;

const imageHandler = (path: string) =>
  [
    'import { http, HttpResponse } from "msw";',
    "",
    `export const handler = http.post("${path}", () => HttpResponse.json({}));`,
    "",
  ].join("\n");

const customRules = [
  {
    rule: "prefer-object-derived-union",
    path: component("union"),
    code: 'export type Status = "draft" | "published";\n',
  },
  {
    rule: "prefer-generated-image-msw-handler",
    path: testFile("image-handler"),
    code: imageHandler("*/images"),
  },
  {
    rule: "prefer-named-exports-in-utils",
    path: utility("default-export"),
    code: "const answer = 42;\n\nexport default answer;\n",
  },
  {
    rule: "limit-props-keys",
    path: component("props"),
    code: "export type CardProps = { a: string; b: string; c: string; d: string; e: string; f: string };\n",
  },
  {
    rule: "require-blank-line-between-form-fields",
    path: component("form"),
    code: [
      "export const Form = () => (",
      "  <form>",
      "    <input />",
      "    <input />",
      "  </form>",
      ");",
      "",
    ].join("\n"),
  },
];

const syntaxRestrictions = [
  {
    syntax: "let",
    path: utility("let"),
    code: "export let count = 0;\ncount += 1;\n",
    message: /\blet\b/,
  },
  {
    syntax: "a function declaration",
    path: utility("function-declaration"),
    code: "/** Returns the answer. */\nexport function answer() {\n  return 42;\n}\n",
    message: /arrow function/i,
  },
  {
    syntax: "React. namespace access",
    path: component("react-namespace"),
    code: 'import * as React from "react";\n\nexport const element = React.createElement("p");\n',
    message: /React namespace/i,
  },
  {
    syntax: "an unbraced JSX string attribute",
    path: component("string-attribute"),
    code: 'export const Label = () => <p title="unbraced" />;\n',
    message: /JSX string attribute/i,
  },
];

const sharedImportsFeature = {
  path: component("imports-feature"),
  code: `export { value } from "@/features/${fixtureName}-b";\n`,
};
const featureImportsFeature = {
  path: feature("a"),
  code: `export { value } from "@/features/${fixtureName}-b";\n`,
};
const importedFeature = { path: feature("b"), code: "export const value = 1;\n" };

/** Close relatives of the violations above that the configuration must accept. */
const conforming = [
  { path: component("conforming"), code: "export const Label = () => <p title={'braced'} />;\n" },
  { path: testFile("other-handler"), code: imageHandler("*/sections") },
  {
    path: `src/features/${fixtureName}-b/consumer.ts`,
    code: `export { value } from "@/features/${fixtureName}-b";\n`,
  },
];

const lintFixtures = Object.fromEntries(
  [
    ...customRules,
    ...syntaxRestrictions,
    sharedImportsFeature,
    featureImportsFeature,
    importedFeature,
    ...conforming,
  ].map(({ path, code }) => [path, code]),
);

removeAllFixtures();
process.on("exit", removeAllFixtures);
afterAll(removeAllFixtures);

describe.each([...applications])("issue #3 acceptance: %s", (application) => {
  const cwd = applicationDirectory(application);

  describe("AC1: bun run lint runs oxlint then eslint and succeeds", () => {
    test(
      "succeeds on the application as committed",
      async () => {
        const result = await run(cwd, ["lint"]);

        expectSuccess(result);
        expect(result.stderr).toMatch(/\$ .*\boxlint\b.*\beslint\b/);
      },
      commandTimeout,
    );

    test(
      "reports oxlint's findings before eslint's",
      async () => {
        // `debugger` is a warning that only oxlint reports, so the chain carries
        // on to eslint, which alone reports `let`.
        const path = utility("order");
        try {
          writeFixtures(application, { [path]: "export let count = 0;\ncount += 1;\ndebugger;\n" });
          const { exitCode, stdout, stderr } = await run(cwd, ["lint"]);

          expect(stdout, stderr).toContain("no-debugger");
          expect(stdout, stderr).toContain("no-restricted-syntax");
          expect(stdout.indexOf("no-debugger")).toBeLessThan(
            stdout.indexOf("no-restricted-syntax"),
          );
          expect(exitCode).not.toBe(0);
        } finally {
          removeFixtures(application);
        }
      },
      commandTimeout,
    );
  });

  describe("AC7: bun run lint:markup runs", () => {
    test(
      "checks the application's markup and succeeds",
      async () => {
        const result = await run(cwd, ["lint:markup"]);

        expectSuccess(result);
        expect(result.stderr).toMatch(/\$ .*\bmarkuplint\b/);
        expect(result.stdout + result.stderr).toContain("App.tsx");
      },
      commandTimeout,
    );
  });

  describe("eslint with the application's own configuration", () => {
    const results = new Map<string, LintMessage[]>();

    const messagesFor = (path: string) => {
      const messages = results.get(join(cwd, path));
      if (!messages) {
        throw new Error(`eslint returned no result for ${path}`);
      }
      // A file eslint cannot parse or skips would otherwise look rule-free.
      expect(messages.filter(({ ruleId }) => ruleId === null)).toEqual([]);
      return messages;
    };

    const errorsFrom = (path: string, ruleId: string) =>
      messagesFor(path).filter(
        (message) => message.ruleId === ruleId && message.severity === errorSeverity,
      );

    beforeAll(async () => {
      try {
        writeFixtures(application, lintFixtures);
        const { stdout, stderr } = await run(cwd, [
          "eslint",
          "--format",
          "json",
          ...Object.keys(lintFixtures),
        ]);
        if (!stdout.trimStart().startsWith("[")) {
          throw new Error(`eslint produced no JSON report.\n${stdout}\n${stderr}`);
        }
        for (const { filePath, messages } of JSON.parse(stdout) as LintResult[]) {
          results.set(filePath, messages);
        }
      } finally {
        removeFixtures(application);
      }
    }, commandTimeout);

    test.each(customRules.map(({ rule, path }) => [rule, path] as const))(
      "AC2: custom rule %s is active",
      (rule, path) => {
        expect(errorsFrom(path, `local/${rule}`)).toHaveLength(1);
      },
    );

    test.each(syntaxRestrictions.map(({ syntax, path, message }) => [syntax, path, message]))(
      "AC3: %s is an error",
      (_syntax, path, message) => {
        const errors = errorsFrom(path as string, "no-restricted-syntax");

        expect(errors).toHaveLength(1);
        expect(errors[0]?.message).toMatch(message as RegExp);
      },
    );

    test("AC4: importing features/ from shared/ is a boundaries/dependencies error", () => {
      expect(errorsFrom(sharedImportsFeature.path, "boundaries/dependencies")).toHaveLength(1);
    });

    test("AC5: importing features/b from features/a is an error", () => {
      expect(errorsFrom(featureImportsFeature.path, "boundaries/dependencies")).toHaveLength(1);
    });

    test.each(conforming.map(({ path }) => path.replace(fixtureName, "fixture")))(
      "conforming code is accepted: %s",
      (path) => {
        const errors = messagesFor(path.replace("fixture", fixtureName)).filter(
          ({ severity }) => severity === errorSeverity,
        );

        expect(errors).toEqual([]);
      },
    );
  });
});

describe("issue #3 acceptance: AC6: custom rule regression tests", () => {
  const configDirectory = join(repositoryRoot, "packages", "config");
  const report: { current?: CommandResult } = {};

  beforeAll(async () => {
    report.current = await run(configDirectory, ["test"]);
  }, commandTimeout);

  test("run and pass", () => {
    const result = report.current as CommandResult;

    expectSuccess(result);
    // Zero collected tests also exits successfully.
    expect(result.stdout).toMatch(/\bpass [1-9]\d*/);
    expect(result.stdout).toMatch(/\bfail 0\b/);
  });

  test.each(customRules.map(({ rule }) => rule))("cover %s", (rule) => {
    expect(report.current?.stdout).toContain(rule);
  });
});
