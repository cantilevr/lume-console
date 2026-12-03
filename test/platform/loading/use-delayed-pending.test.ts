import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";

function render(isPending: boolean) {
  return renderHook(({ isPending }) => useDelayedPending(isPending), {
    initialProps: { isPending },
  });
}

function wait(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

describe("useDelayedPending", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows nothing for the first 300 ms", () => {
    // given
    const { result } = render(true);

    // when
    wait(299);

    // then
    expect(result.current).toBe(false);
  });

  it("shows from 300 ms", () => {
    // given
    const { result } = render(true);

    // when
    wait(300);

    // then
    expect(result.current).toBe(true);
  });

  it("never shows what ends within 300 ms", () => {
    // given
    const { result, rerender } = render(true);
    wait(250);

    // when
    rerender({ isPending: false });
    wait(1000);

    // then
    expect(result.current).toBe(false);
  });

  it("keeps showing for at least 500 ms once shown", () => {
    // given
    const { result, rerender } = render(true);
    wait(300);

    // when
    rerender({ isPending: false });
    wait(499);

    // then
    expect(result.current).toBe(true);
    wait(1);
    expect(result.current).toBe(false);
  });

  it("stops at once when it ends after 500 ms shown", () => {
    // given
    const { result, rerender } = render(true);
    wait(1000);

    // when
    rerender({ isPending: false });
    wait(0);

    // then
    expect(result.current).toBe(false);
  });
});
