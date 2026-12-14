import { toast } from "sonner";
import { afterEach } from "vitest";

window.matchMedia ??= (media: string) =>
  ({
    media,
    matches: false,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- MediaQueryList still declares it
    addListener: () => undefined,
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- MediaQueryList still declares it
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }) satisfies MediaQueryList;

URL.createObjectURL ??= () => `blob:${crypto.randomUUID()}`;
URL.revokeObjectURL ??= () => undefined;

window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.setPointerCapture ??= () => undefined;
Element.prototype.releasePointerCapture ??= () => undefined;
Element.prototype.scrollIntoView ??= () => undefined;

afterEach(() => {
  toast.dismiss();
});
