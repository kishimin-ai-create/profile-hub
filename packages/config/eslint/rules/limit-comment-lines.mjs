const maximumCommentLines = 5;

const limitCommentLines = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Limit a comment to five consecutive lines",
    },
    schema: [],
    messages: {
      tooLong:
        "This comment has {{lines}} lines. Keep it to {{maximum}} and link to the issue or ADR for the rest.",
    },
  },
  create: (context) => {
    const { sourceCode } = context;

    const startsItsLine = ({ loc }) =>
      sourceCode.lines[loc.start.line - 1].slice(0, loc.start.column).trim().replace("{", "") ===
      "";

    return {
      Program: () => {
        const blocks = [];
        for (const { loc } of sourceCode.getAllComments().filter(startsItsLine)) {
          const previous = blocks.at(-1);
          if (previous?.end.line === loc.start.line - 1) {
            previous.end = loc.end;
          } else {
            blocks.push({ start: loc.start, end: loc.end });
          }
        }

        for (const loc of blocks) {
          const lines = loc.end.line - loc.start.line + 1;
          if (lines > maximumCommentLines) {
            context.report({
              loc,
              messageId: "tooLong",
              data: { lines, maximum: maximumCommentLines },
            });
          }
        }
      },
    };
  },
};

export default limitCommentLines;
