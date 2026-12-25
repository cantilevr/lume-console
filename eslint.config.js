import path from "node:path";
import js from "@eslint/js";
import boundaries from "eslint-plugin-boundaries";
import importX from "eslint-plugin-import-x";
import promise from "eslint-plugin-promise";
import react from "eslint-plugin-react";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import tseslint from "typescript-eslint";

const products = ["cellar"];

const views = ["src/features/*/pages/**", "src/features/*/components/**", "src/app/shell/**"];

const clientUsers = ["src/features/*/api/**", "src/platform/**"];

const noEnum = {
  selector: "TSEnumDeclaration",
  message: "Use a union of strings, not an enum.",
};

const noPermissions = [
  "MemberExpression[property.name='permissions']",
  "MemberExpression[computed=true][property.value='permissions']",
  "ObjectPattern > Property[key.name='permissions']",
  "ObjectPattern > Property[key.value='permissions']",
].map((selector) => ({ selector, message: "Only platform/access/ reads permissions." }));

const actionThroughUseAction = [
  {
    selector: "MemberExpression[property.name=/^(mutate|mutateAsync)$/]",
    message: "Every action goes through useAction, from platform/access/.",
  },
  {
    selector: "MemberExpression[computed=true][property.value=/^(mutate|mutateAsync)$/]",
    message: "Every action goes through useAction, from platform/access/.",
  },
  {
    selector: "ObjectPattern > Property[key.name=/^(mutate|mutateAsync)$/]",
    message: "Every action goes through useAction, from platform/access/.",
  },
];

const useActionPermission = [
  "CallExpression[callee.name='useAction'] > ObjectExpression > Property[key.name='permission']:not([value.type='MemberExpression'][value.object.name='permissionOf'])",
  "CallExpression[callee.name='useAction'] > ObjectExpression > SpreadElement",
  "CallExpression[callee.name='useAction'][arguments.0.type!='ObjectExpression']",
  "ImportSpecifier[imported.name='useAction'][local.name!='useAction']",
].map((selector) => ({
  selector,
  message: "useAction's permission is a value from permissionOf, written in its call.",
}));

const noClientImportExpression = {
  selector: "ImportExpression[source.value=/^@cantilevr\\/lume-api-client/]",
  message: "Only a feature's api/ and platform/ import the client.",
};

const API_SOURCE = "/^(\\.\\/|@\\/features\\/[^/]+\\/)api\\//";

const noApiTypes = [
  ...[
    `ImportDeclaration[importKind='type'][source.value=${API_SOURCE}]`,
    `ImportDeclaration[source.value=${API_SOURCE}] > ImportSpecifier[importKind='type']`,
    `TSImportType[argument.literal.value=${API_SOURCE}]`,
    `ExportNamedDeclaration[exportKind='type'][source.value=${API_SOURCE}]`,
    `ExportNamedDeclaration[source.value=${API_SOURCE}] > ExportSpecifier[exportKind='type']`,
  ].map((selector) => ({
    selector,
    message: "A type comes from the feature's model/, not its api/.",
  })),
  {
    selector: `ExportAllDeclaration[source.value=${API_SOURCE}]`,
    message: "Re-export from api/ by name, never with export *.",
  },
];

const noHtmlElements = {
  selector: "JSXOpeningElement[name.name=/^[a-z]/]",
  message: "Pages, feature components and the shell are made of components, not HTML elements.",
};

const noParentImports = {
  group: ["..", "../*"],
  message: "Import across folders with @/, @test/ or @build/.",
};

const noParentImportExpression = {
  selector:
    ":matches(ImportExpression[source.value=/^\\.\\.(\\/|$)/], TSImportType[argument.literal.value=/^\\.\\.(\\/|$)/])",
  message: noParentImports.message,
};

const noClient = {
  group: ["@cantilevr/lume-api-client", "@cantilevr/lume-api-client/*"],
  message: "Only a feature's api/ and platform/ import the client.",
};

const sameFeature = (...types) => ({
  to: {
    element: {
      types,
      captured: { feature: "{{ from.element.captured.feature }}" },
    },
  },
});

const anotherFeaturesIndex = {
  to: {
    element: {
      type: "feature",
      fileInternalPath: "index.ts",
      captured: { feature: `!(${products.join("|")})` },
    },
  },
};

const featureParts = [
  "feature",
  "feature-model",
  "feature-api",
  "feature-components",
  "feature-pages",
  "feature-storage",
];

const noAliasWithinFolder = {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    const folder = path.dirname(path.relative(context.cwd, context.filename));
    const check = (node) => {
      const source = node.source?.value;
      if (typeof source !== "string" || !source.startsWith("@/")) return;
      if (path.dirname(path.join("src", source.slice(2))) === folder) {
        context.report({ node: node.source, message: "Import within one folder with ./." });
      }
    };

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};

export default tseslint.config(
  { ignores: ["dist", "src/app/route-tree.gen.ts"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      "no-restricted-imports": ["error", { patterns: [noParentImports] }],
      "no-restricted-syntax": ["error", noParentImportExpression],
    },
  },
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
      "@typescript-eslint/no-deprecated": "error",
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
      "no-restricted-syntax": ["error", noEnum, noParentImportExpression],
    },
  },
  {
    files: ["*.config.{js,ts}"],
    rules: { "import-x/no-default-export": "off" },
  },
  {
    files: ["src/**"],
    plugins: { boundaries, lume: { rules: { "no-alias-within-folder": noAliasWithinFolder } } },
    settings: {
      "import/resolver": { typescript: { project: "./tsconfig.app.json" } },
      "boundaries/elements": [
        { type: "app", pattern: "src/app", partialMatch: false },
        ...["model", "api", "components", "pages", "storage"].map((part) => ({
          type: `feature-${part}`,
          pattern: `src/features/*/${part}`,
          partialMatch: false,
          capture: ["feature"],
        })),
        {
          type: "feature",
          pattern: "src/features/*",
          partialMatch: false,
          capture: ["feature"],
        },
        { type: "testing", pattern: "src/platform/testing", partialMatch: false },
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
              allow: { to: { element: { types: ["app", ...featureParts, "platform", "ui"] } } },
            },
            {
              from: { element: { type: "feature" } },
              allow: [
                sameFeature(...featureParts),
                anotherFeaturesIndex,
                { to: { element: { types: ["platform", "ui"] } } },
              ],
            },
            {
              from: { element: { type: "feature-model" } },
              allow: [
                sameFeature("feature-model"),
                anotherFeaturesIndex,
                { to: { element: { type: "platform" } } },
              ],
            },
            {
              from: { element: { type: "feature-api" } },
              allow: [
                sameFeature("feature-api", "feature-model", "feature-storage"),
                anotherFeaturesIndex,
                { to: { element: { type: "platform" } } },
              ],
            },
            {
              from: { element: { types: ["feature-components", "feature-pages"] } },
              allow: [
                sameFeature("feature-components", "feature-pages", "feature-model", "feature-api"),
                anotherFeaturesIndex,
                { to: { element: { types: ["platform", "ui"] } } },
              ],
            },
            {
              from: { element: { type: "platform" } },
              allow: { to: { element: { types: ["platform", "ui"] } } },
            },
            {
              from: { element: { type: "testing" } },
              allow: { to: { element: { types: ["testing", "app", "platform", "ui"] } } },
            },
            {
              from: { element: { type: "ui" } },
              allow: { to: { element: { type: "ui" } } },
            },
          ],
        },
      ],
      "boundaries/no-unknown-dependencies": "error",
      "boundaries/no-unknown-files": "error",
      "lume/no-alias-within-folder": "error",
      "no-restricted-imports": ["error", { patterns: [noParentImports, noClient] }],
      "no-restricted-syntax": [
        "error",
        noEnum,
        noParentImportExpression,
        ...noPermissions,
        noClientImportExpression,
        ...actionThroughUseAction,
        ...useActionPermission,
      ],
    },
  },
  {
    files: ["src/ui/**"],
    rules: { "lume/no-alias-within-folder": "off" },
  },
  {
    files: clientUsers,
    rules: {
      "no-restricted-imports": ["error", { patterns: [noParentImports] }],
      "no-restricted-syntax": [
        "error",
        noEnum,
        noParentImportExpression,
        ...noPermissions,
        ...actionThroughUseAction,
        ...useActionPermission,
      ],
    },
  },
  {
    files: ["src/platform/access/**"],
    rules: {
      "no-restricted-syntax": ["error", noEnum, noParentImportExpression, ...useActionPermission],
    },
  },
  {
    files: views,
    rules: {
      "no-restricted-syntax": [
        "error",
        noEnum,
        noParentImportExpression,
        ...noPermissions,
        noClientImportExpression,
        noHtmlElements,
        ...noApiTypes,
        ...actionThroughUseAction,
        ...useActionPermission,
      ],
      "react/forbid-component-props": ["error", { forbid: ["className", "style"] }],
    },
  },
  {
    files: ["src/features/*/index.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        noEnum,
        noParentImportExpression,
        ...noPermissions,
        noClientImportExpression,
        ...noApiTypes,
        ...actionThroughUseAction,
        ...useActionPermission,
      ],
    },
  },
);
