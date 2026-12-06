window.matchMedia ??= (media: string) =>
  ({
    media,
    matches: false,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }) satisfies MediaQueryList;

URL.createObjectURL ??= () => `blob:${crypto.randomUUID()}`;
URL.revokeObjectURL ??= () => undefined;
