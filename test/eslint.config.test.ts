import path from "node:path";
import { ESLint } from "eslint";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "..");
const fixture = path.join(root, "test/fixtures/lint");
const repoDirectory = process.cwd();

const eslint = new ESLint({
  cwd: fixture,
  overrideConfigFile: path.join(root, "eslint.config.js"),
});

const boundaries = "a feature imports only platform/, ui/ and other features' index.ts";
const client = "only a feature's api/ and platform/ import the client";
const permissions = "nothing outside platform/access/ reads .permissions";
const views = "pages, feature components and the shell use no HTML elements, className or style";

describe("lint", () => {
  beforeAll(() => {
    process.chdir(fixture);
  });

  afterAll(() => {
    process.chdir(repoDirectory);
  });

  it.each([
    [
      boundaries,
      "src/features/account/pages/imports-identity-internals.tsx",
      ["boundaries/dependencies"],
    ],
    [boundaries, "src/platform/imports-feature.ts", ["boundaries/dependencies"]],
    [boundaries, "src/ui/imports-platform.tsx", ["boundaries/dependencies"]],
    [boundaries, "src/features/account/pages/imports-identity-index.tsx", []],
    [boundaries, "src/features/identity/index.ts", []],
    [client, "src/features/account/pages/imports-client.tsx", ["no-restricted-imports"]],
    [client, "src/features/identity/api/use-me.ts", []],
    [client, "src/platform/api/client.ts", []],
    [permissions, "src/features/account/api/reads-permissions.ts", ["no-restricted-syntax"]],
    [permissions, "src/features/account/api/destructures-permissions.ts", ["no-restricted-syntax"]],
    [permissions, "src/platform/access/use-access.ts", []],
    [views, "src/features/account/pages/html-element.tsx", ["no-restricted-syntax"]],
    [views, "src/app/shell/html-element.tsx", ["no-restricted-syntax"]],
    [views, "src/features/account/components/class-name.tsx", ["react/forbid-component-props"]],
    [views, "src/app/shell/style.tsx", ["react/forbid-component-props"]],
    [views, "src/features/account/pages/made-of-components.tsx", []],
    [views, "src/ui/button.tsx", []],
  ])("keeps %s: %s breaks %j", async (_, file, rules) => {
    // given
    const fixtureFile = path.join(fixture, file);

    // when
    const [result] = await eslint.lintFiles([fixtureFile]);

    // then
    expect(result.messages.map((message) => message.ruleId)).toEqual(rules);
  });
});
