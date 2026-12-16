import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { useCopied } from "@/ui/use-copied";

function withFakeTimers() {
  vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
}

describe("useCopied", () => {
  it("copies its value, and says it's copied", async () => {
    // given
    withFakeTimers();
    const { result } = renderHook(() => useCopied("quinta-x"));

    // when
    await act(() => result.current.copy());

    // then
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("quinta-x");
    expect(result.current.isCopied).toBe(true);
  });

  it("says it's copied for 2 seconds from the last copy", async () => {
    // given
    withFakeTimers();
    const { result } = renderHook(() => useCopied("quinta-x"));
    await act(() => result.current.copy());
    await act(() => vi.advanceTimersByTimeAsync(1500));

    // when
    await act(() => result.current.copy());
    await act(() => vi.advanceTimersByTimeAsync(1500));

    // then
    expect(result.current.isCopied).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(result.current.isCopied).toBe(false);
  });
});
