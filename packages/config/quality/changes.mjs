/** The added lines of each file in the output of `git diff --unified=0`. */
export const changedLines = (diff) => {
  const files = diff.split(/^diff --git /m);
  return new Map(
    files.flatMap((file) => {
      const path = /^\+\+\+ b\/(.+?)\t?$/m.exec(file.replaceAll("\r", ""))?.[1];
      const ranges = [...file.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)]
        .map(([, start, count = "1"]) => [Number(start), Number(count)])
        .filter(([, count]) => count > 0)
        .map(([start, count]) => `${start}-${start + count - 1}`);
      return ranges.length > 0 ? [[path, ranges]] : [];
    }),
  );
};

const source = [
  /^apps\/[^/]+\/src\/.+\.tsx?$/,
  /^apps\/api\/drizzle\.config\.factory\.ts$/,
  /^packages\/(?!config\/)[^/]+\/src\/.+\.tsx?$/,
  /^packages\/config\/(acceptance-review|limits|property|quality|eslint\/rules)\/.+\.mjs$/,
];
const notSource = [
  /\.(test|spec|stories|d)\.[cm]?[jt]sx?$/,
  /\/src\/(gen|models|tests|api\/endpoints)\//,
  /\/src\/main\.tsx$/,
  // These only read files, start programs or send requests, around code that has tests.
  /\/config\/[^/]+\/((build|check|make|notify|record|run|upload)-[^/]+|discord|repository|setup)\.mjs$/,
];
const isSource = (path) =>
  source.some((pattern) => pattern.test(path)) && !notSource.some((pattern) => pattern.test(path));

/** What Stryker has to change, for each workspace, with paths as seen from there. */
export const mutationTargets = (lines) => {
  const targets = new Map();
  for (const [path, ranges] of [...lines].filter(([each]) => isSource(each))) {
    const workspace = path.split("/").slice(0, 2).join("/");
    const inside = path.slice(workspace.length + 1);
    targets.set(workspace, [
      ...(targets.get(workspace) ?? []),
      ...ranges.map((range) => `${inside}:${range}`),
    ]);
  }
  return targets;
};

export const hasCode = (paths) => paths.some((path) => /\.([cm]?[jt]sx?|feature)$/.test(path));
