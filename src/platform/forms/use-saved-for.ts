import { useEffect, useState } from "react";

export const savedMs = 3000;

export function useSavedFor(ms: number, isHidden: boolean) {
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    if (savedAt === null) return;
    const timer = setTimeout(() => setSavedAt(null), ms);
    return () => clearTimeout(timer);
  }, [savedAt, ms]);

  useEffect(() => {
    if (isHidden) setSavedAt(null);
  }, [isHidden]);

  return {
    isSaved: savedAt !== null,
    showSaved: () => setSavedAt(Date.now()),
    hideSaved: () => setSavedAt(null),
  };
}
