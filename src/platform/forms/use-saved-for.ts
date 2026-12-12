import { useEffect, useState } from "react";

export const savedMs = 3000;

export function useSavedFor(ms: number, isHidden: boolean, savedSince: number | null = null) {
  const [savedAt, setSavedAt] = useState<number | null>(() =>
    savedSince !== null && Date.now() - savedSince < ms ? savedSince : null,
  );

  useEffect(() => {
    if (savedAt === null) return;
    const timer = setTimeout(() => setSavedAt(null), savedAt + ms - Date.now());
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
