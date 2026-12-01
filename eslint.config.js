import js from "@eslint/js";
import boundaries from "eslint-plugin-boundaries";
import importX from "eslint-plugin-import-x";
import promise from "eslint-plugin-promise";
import react from "eslint-plugin-react";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import tseslint from "typescript-eslint";

const views = ["src/features/*/pages/**", "src/features/*/components/**", "src/app/shell/**"];
const clientUsers = ["src/features/*/api/**", "src/platform/**"];

const noEnum = {
  selector: "TSEnumDeclaration",
  message: "Use a union of strings, not an enum.",
};
const noPermissions = [
  {
    selector: "MemberExpression[property.name='permissions']",
    message: "Only platform/access/ reads permissions.",
  },
  {
    selector: "ObjectPattern > Property[key.name='permissions']",
    message: "Only platform/access/ reads permissions.",
  },
];
const noHtmlElements = {
  selector: "JSXOpeningElement[name.name=/^[a-z]/]",
  message: "Pages, feature components and the shell are made of components, not HTML elements.",
};

const noParentImports = {
  group: ["../*"],
  message: "Import across folders with @/.",
};
const noClient = {
  group: ["@cantilevr/lume-api-client", "@cantilevr/lume-api-client/*"],
  message: "Only a feature's api/ and platform/ import the client.",
};

export default tseslint.config(
  { ignores: ["dist", "src/app/route-tree.gen.ts", "test/fixtures"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: {
      "import-x": importX,
      promise,
      react,
      "simple-import-sort": simpleImportSort,
    },
    settings: { react: { version: "19.3" } },
    rules: {
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: false },
      ],
      "import-x/no-default-export": "error",
      "promise/prefer-await-to-then": "error",
      "react/function-component-definition": [
        "error",
        { namedComponents: "function-declaration", unnamedComponents: "arrow-function" },
      ],
      "simple-import-sort/imports": ["error", { groups: [["^\\u0000", "^node:", "^@?\\w", "^"]] }],
      "simple-import-sort/exports": "error",
      "no-restricted-syntax": ["error", noEnum],
    },
  },
  {
    files: ["*.config.{js,ts}"],
    rules: { "import-x/no-default-export": "off" },
  },
  {
    files: ["src/**"],
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: { project: "./tsconfig.app.json" } },
      "boundaries/elements": [
        { type: "app", pattern: "src/app", partialMatch: false },
        {
          type: "feature",
          pattern: "src/features/*",
          partialMatch: false,
          capture: ["feature"],
        },
        { type: "platform", pattern: "src/platform", partialMatch: false },
        { type: "ui", pattern: "src/ui", partialMatch: false },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            { allow: { to: { module: { origin: ["external", "core"] } } } },
            {
              from: { element: { type: "app" } },
              allow: { to: { element: { types: ["app", "feature", "platform", "ui"] } } },
            },
            {
              from: { element: { type: "feature" } },
              allow: [
                {
                  to: {
                    element: {
                      type: "feature",
                      captured: { feature: "{{ from.element.captured.feature }}" },
                    },
                  },
                },
                { to: { element: { type: "feature", fileInternalPath: "index.ts" } } },
                { to: { element: { types: ["platform", "ui"] } } },
              ],
            },
            {
              from: { element: { type: "platform" } },
              allow: { to: { element: { types: ["platform", "ui"] } } },
            },
            {
              from: { element: { type: "ui" } },
              allow: { to: { element: { type: "ui" } } },
            },
          ],
        },
      ],
      "no-restricted-imports": ["error", { patterns: [noParentImports, noClient] }],
      "no-restricted-syntax": ["error", noEnum, ...noPermissions],
    },
  },
  {
    files: clientUsers,
    rules: { "no-restricted-imports": ["error", { patterns: [noParentImports] }] },
  },
  {
    files: ["src/platform/access/**"],
    rules: { "no-restricted-syntax": ["error", noEnum] },
  },
  {
    files: views,
    rules: {
      "no-restricted-syntax": ["error", noEnum, ...noPermissions, noHtmlElements],
      "react/forbid-component-props": ["error", { forbid: ["className", "style"] }],
    },
  },
);
