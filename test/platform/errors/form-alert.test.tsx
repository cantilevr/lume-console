import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormAlert } from "@/platform/errors/form-alert";

describe("FormAlert", () => {
  it("shows nothing when nothing failed", () => {
    // when
    render(<FormAlert failure={null} />);

    // then
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the failure's sentence", () => {
    // when
    render(<FormAlert failure={{ text: "Check the fields marked.", reference: null }} />);

    // then
    expect(screen.getByRole("alert").textContent).toBe("Check the fields marked.");
  });

  it("shows the failure's link after the sentence", () => {
    // when
    render(
      <FormAlert
        failure={{
          text: "You already have this wine.",
          reference: null,
          link: <a href="/wines/1">Open it</a>,
        }}
      />,
    );

    // then
    expect(screen.getByRole("alert").textContent).toBe("You already have this wine.Open it");
  });

  it("shows the reference under the sentence when there's one", () => {
    // when
    render(<FormAlert failure={{ text: "Couldn't save.", reference: "4bf92f3577b34da6" }} />);

    // then
    expect(screen.getByRole("alert").textContent).toContain("Reference: 4bf92f35");
  });
});

describe("FormAlert, when someone else changed it", () => {
  it("offers to load the latest", async () => {
    // given
    const loadLatest = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(
      <FormAlert
        failure={{
          text: "This was changed by someone else since you opened it.",
          reference: null,
          loadLatest,
        }}
      />,
    );

    // when
    await user.click(screen.getByRole("button", { name: "Load the latest" }));

    // then
    expect(screen.getByRole("alert").textContent).toContain(
      "This was changed by someone else since you opened it.",
    );
    expect(loadLatest).toHaveBeenCalled();
  });
});
