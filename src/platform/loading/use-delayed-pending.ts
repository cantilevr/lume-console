import { useEffect, useRef, useState } from "react";

export const PENDING_MS = 300;

export const PENDING_MIN_MS = 500;

export function useDelayedPending(isPending: boolean) {
  const [isShown, setIsShown] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (isPending && !isShown) {
      const timer = setTimeout(() => {
        shownAt.current = Date.now();
        setIsShown(true);
      }, PENDING_MS);
      return () => clearTimeout(timer);
    }
    if (!isPending && isShown) {
      const timer = setTimeout(() => setIsShown(false), timeLeftShown(shownAt.current));
      return () => clearTimeout(timer);
    }
  }, [isPending, isShown]);

  return isShown;
}

function timeLeftShown(shownAt: number) {
  return Math.max(0, shownAt + PENDING_MIN_MS - Date.now());
}
