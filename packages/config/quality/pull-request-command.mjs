const opensWithGh = /\bgh\b[^;&|\n]*\bpr\s+create\b/;
const pullsAddress = /repos\/[^/\s]+\/[^/\s]+\/pulls(?=["'\s]|$)/;
// `gh api` sends a POST as soon as it has a field.
const sends =
  /(^|\s)(-f|-F|-d|--field|--raw-field|--input|--data\S*|(-X|--method)[ =]?POST)(\s|=|$)/;

export const createsPullRequest = ({ tool_name: tool, tool_input: input }) => {
  if (tool === "mcp__github__create_pull_request") {
    return true;
  }
  const command = input?.command ?? "";
  return opensWithGh.test(command) || (pullsAddress.test(command) && sends.test(command));
};

/** Where the command runs: the last directory it changes to, or that of the session. */
export const directoryOf = ({ cwd, tool_input: input }) => {
  const changes = [
    ...(input?.command ?? "").matchAll(/(?:^|[;&|\n]\s*)cd\s+(?:"([^"]+)"|([^\s;&|]+))/g),
  ];
  const last = changes.at(-1);
  return last?.[1] ?? last?.[2] ?? cwd;
};
