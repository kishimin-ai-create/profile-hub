// Only where a command can start: `git commit -m "fix gh pr create"` opens nothing.
const start = String.raw`(?:^|[;&|(\n])\s*(?:\w+=\S*\s+)*`;
const opensWithGh = new RegExp(String.raw`${start}gh\b[^;&|\n]*\bpr\s+create\b`);
const callsAddress = new RegExp(String.raw`${start}(?:gh\s+api|curl)\b`);
const pullsAddress = /repos\/[^/\s]+\/[^/\s]+\/pulls(?=["'\s]|$)/;
// `gh api` sends a POST as soon as it has a field.
const sends = /\s(-f|-F|-d|--field|--raw-field|--input|--data\S*|(-X|--method)[ =]?POST)(\s|=|$)/;

/** Quoted text is an argument, unless the shell runs a command inside it. */
const withoutQuotes = (command) =>
  command.replaceAll(/"(?:[^"\\]|\\.)*"|'[^']*'/gs, (text) =>
    text[0] === '"' && text.includes("$(") ? text : '""',
  );

export const createsPullRequest = ({ tool_name: tool, tool_input: input }) => {
  if (tool === "mcp__github__create_pull_request") {
    return true;
  }
  const command = input?.command ?? "";
  const words = withoutQuotes(command);
  const isRequest = callsAddress.test(words) && pullsAddress.test(command) && sends.test(words);
  return opensWithGh.test(words) || isRequest;
};

/** Where the command runs: the last directory it changes to, or that of the session. */
export const directoryOf = ({ cwd, tool_input: input }) => {
  const changes = [
    ...(input?.command ?? "").matchAll(/(?:^|[;&|\n]\s*)cd\s+(?:"([^"]+)"|([^\s;&|]+))/g),
  ];
  const last = changes.at(-1);
  return last?.[1] ?? last?.[2] ?? cwd;
};
