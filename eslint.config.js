import js from "@eslint/js";
import tseslint from "typescript-eslint";
import i18next from "eslint-plugin-i18next";
import prettier from "eslint-config-prettier";

const boundaryMessage = {
  packages: "packages/* không được import apps/* (TDD §3.2).",
  web: "apps/web không được import apps/api (TDD §3.2).",
  lessonEngineNode:
    "packages/lesson-engine/src chỉ export phần không phụ thuộc Node; dùng @chesspath/lesson-engine/node (TDD §4.1).",
};

const packagesBoundaryPattern = {
  group: [
    "**/apps/**",
    "@chesspath/web",
    "@chesspath/api",
    "@chesspath/realtime",
    "@chesspath/worker",
  ],
  message: boundaryMessage.packages,
};

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/*.tsbuildinfo",
      // Vendored Stockfish build (ADR-002, B1b): static asset, not our code.
      "apps/web/public/engine/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    files: ["**/*.{mjs,cjs}", "eslint.config.js"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        __dirname: "readonly",
      },
    },
  },
  {
    // page.evaluate() callbacks here run in the browser, not Node.
    files: [
      "tools/tap-target-check.mjs",
      "tools/lesson-reload-check.mjs",
      "tools/checkpoint-check.mjs",
    ],
    languageOptions: {
      globals: {
        document: "readonly",
        window: "readonly",
      },
    },
  },
  {
    files: ["packages/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [packagesBoundaryPattern],
        },
      ],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/apps/api/**", "@chesspath/api"],
              message: boundaryMessage.web,
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    plugins: { i18next },
    rules: {
      "i18next/no-literal-string": "error",
    },
  },
  {
    files: ["packages/lesson-engine/src/**/*.{ts,tsx}"],
    ignores: [
      "packages/lesson-engine/src/node.ts",
      "packages/lesson-engine/src/content/fs-content-source.ts",
      "packages/lesson-engine/src/**/__tests__/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            packagesBoundaryPattern,
            {
              group: ["node:*"],
              message: boundaryMessage.lessonEngineNode,
            },
          ],
        },
      ],
    },
  },
);
