import { useEffect, useRef, useState } from "react";

export function useFocusAfterRemoving(isRemoved: boolean) {
  const uploadButton = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLFieldSetElement>(null);
  const [isFocusing, setIsFocusing] = useState(false);

  useEffect(() => {
    if (!isFocusing || !isRemoved) return;
    setIsFocusing(false);
    (uploadButton.current ?? group.current)?.focus();
  }, [isFocusing, isRemoved]);

  return { uploadButton, group, focusOnceRemoved: () => setIsFocusing(true) };
}
