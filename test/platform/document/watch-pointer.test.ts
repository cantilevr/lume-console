import { afterEach, describe, expect, it, vi } from "vitest";
import { watchPointer } from "@/platform/document/watch-pointer";

type Listener = () => void;

function fakePointer(isCoarse: boolean) {
  const listeners = new Set<Listener>();
  const query = {
    matches: isCoarse,
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
  };

  vi.stubGlobal("matchMedia", (media: string) => {
    expect(media).toBe("(pointer: coarse)");
    return query;
  });

  return {
    change(isNowCoarse: boolean) {
      query.matches = isNowCoarse;
      listeners.forEach((listener) => listener());
    },
  };
}

describe("watchPointer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.pointer;
  });

  it("marks the page as touch when the pointer is coarse", () => {
    // given
    fakePointer(true);

    // when
    watchPointer();

    // then
    expect(document.documentElement.dataset.pointer).toBe("touch");
  });

  it("marks the page as mouse when the pointer is fine", () => {
    // given
    fakePointer(false);

    // when
    watchPointer();

    // then
    expect(document.documentElement.dataset.pointer).toBe("mouse");
  });

  it("follows the pointer when it changes", () => {
    // given
    const pointer = fakePointer(false);
    watchPointer();

    // when
    pointer.change(true);

    // then
    expect(document.documentElement.dataset.pointer).toBe("touch");
  });

  it("stops following the pointer once stopped", () => {
    // given
    const pointer = fakePointer(false);
    const stop = watchPointer();

    // when
    stop();
    pointer.change(true);

    // then
    expect(document.documentElement.dataset.pointer).toBe("mouse");
  });
});
