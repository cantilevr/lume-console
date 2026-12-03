import axe from "axe-core";

export async function accessibilityViolations(container: Element = document.body) {
  const { violations } = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });
  return violations.map(({ id, help }) => `${id}: ${help}`);
}
