import { useEffect, useRef, useState } from "react";

const copiedForMs = 2000;

// Copies a value, and says it's copied for 2 seconds from the last copy.
function useCopied(value: string) {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setIsCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsCopied(false), copiedForMs);
  }

  return { isCopied, copy };
}

export { useCopied };
