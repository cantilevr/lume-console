import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountLogo, initialsOf } from "@/features/account/components/account-logo";

describe("AccountLogo", () => {
  it.each([
    ["Casa Ferreira", "CF"],
    ["Adega do Porto", "AP"],
    ["Tasca", "T"],
    ["  ávila   bar ", "ÁB"],
  ])("shows %s as %s without a logo", (name, initials) => {
    // when
    render(<AccountLogo account={{ name, logoUrl: null }} />);

    // then
    expect(screen.getByText(initials)).toBeDefined();
    expect(initialsOf(name)).toBe(initials);
  });
});
