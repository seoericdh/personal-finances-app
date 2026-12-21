const toolDirectives = [
  /^\s*@ts-expect-error(?![\w-])/,
  /^\s*@ts-nocheck(?![\w-])/,
  /^\/\s*<reference\s/,
  /^\s*@vitest-environment(?![\w-])/,
];

const isAllowed = (comment) =>
  comment.type === "Shebang" ||
  toolDirectives.some((pattern) => pattern.test(comment.value));

export default {
  meta: {
    type: "suggestion",
    messages: {
      noComments:
        "Comments are not allowed. Use clear names and small functions, and put explanations in the docs.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!isAllowed(comment)) {
            context.report({ loc: comment.loc, messageId: "noComments" });
          }
        }
      },
    };
  },
};
