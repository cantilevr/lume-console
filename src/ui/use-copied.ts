import { useEffect, useRef, useState } from "react";

const COPIED_FOR_MS = 2000;

function useCopied(value: string) {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setIsCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsCopied(false), COPIED_FOR_MS);
  }

  return { isCopied, copy };
}

export { useCopied };
