import { useEffect, useState } from "react";

export const SAVED_MS = 3000;

export function useSavedFor(ms: number, isHidden: boolean, savedSince: number | null = null) {
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // Set once drawn, not as it's drawn: a live region reads out a change, not what it starts with.
  useEffect(() => {
    if (savedSince !== null && Date.now() - savedSince < ms) setSavedAt(savedSince);
  }, [savedSince, ms]);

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
