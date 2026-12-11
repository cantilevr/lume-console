import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Form } from "@/ui/form";
import { Input } from "@/ui/input";

describe("Form", () => {
  it("submits without the browser's own checks", async () => {
    // given
    const onSubmit = vi.fn((event: React.SubmitEvent) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <Form onSubmit={onSubmit}>
        <Input aria-label="Email" type="email" required />
      </Form>,
    );

    // when
    await user.type(screen.getByLabelText("Email"), "{Enter}");

    // then
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
