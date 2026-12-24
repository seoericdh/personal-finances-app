import js from "@eslint/js";
import tseslint from "typescript-eslint";
import noComments from "./eslint-rules/no-comments.js";

export default tseslint.config(
  {
    ignores: [
      "node_modules/",
      "dist/",
      "dist-pwa/",
      "coverage/",
      "playwright-report/",
      "test-results/",
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    plugins: { local: { rules: { "no-comments": noComments } } },
    rules: { "local/no-comments": "error" },
  },
);
