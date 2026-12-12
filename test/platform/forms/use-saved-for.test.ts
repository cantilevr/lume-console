import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSavedFor } from "@/platform/forms/use-saved-for";

describe("useSavedFor", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says saved for its time, from the latest save", () => {
    // given
    vi.useFakeTimers();
    const { result } = renderHook(() => useSavedFor(3000, false));
    act(() => result.current.showSaved());
    act(() => vi.advanceTimersByTime(2000));

    // when
    act(() => result.current.showSaved());
    act(() => vi.advanceTimersByTime(2000));

    // then
    expect(result.current.isSaved).toBe(true);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.isSaved).toBe(false);
  });

  it("says saved for what's left of its time, from a save made before it", () => {
    // given
    vi.useFakeTimers();
    const savedSince = Date.now() - 1000;

    // when
    const { result } = renderHook(() => useSavedFor(3000, false, savedSince));

    // then
    expect(result.current.isSaved).toBe(true);
    act(() => vi.advanceTimersByTime(1999));
    expect(result.current.isSaved).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.isSaved).toBe(false);
  });

  it("starts not saved, then says saved, so a live region announces it", () => {
    // given
    const shown: boolean[] = [];
    const savedSince = Date.now();

    // when
    renderHook(() => {
      const saved = useSavedFor(3000, false, savedSince);
      shown.push(saved.isSaved);
      return saved;
    });

    // then
    expect(shown).toEqual([false, true]);
  });

  it("doesn't say saved for a save made longer ago than its time", () => {
    // when
    const { result } = renderHook(() => useSavedFor(3000, false, Date.now() - 3000));

    // then
    expect(result.current.isSaved).toBe(false);
  });

  it("stops saying saved when told", () => {
    // given
    const { result } = renderHook(() => useSavedFor(3000, false));
    act(() => result.current.showSaved());

    // when
    act(() => result.current.hideSaved());

    // then
    expect(result.current.isSaved).toBe(false);
  });

  it("stops saying saved once hidden", () => {
    // given
    const { result, rerender } = renderHook(({ isHidden }) => useSavedFor(3000, isHidden), {
      initialProps: { isHidden: false },
    });
    act(() => result.current.showSaved());

    // when
    rerender({ isHidden: true });

    // then
    expect(result.current.isSaved).toBe(false);
  });
});
