import { useEffect, useRef, useState } from "react";

export const pendingMs = 300;
export const pendingMinMs = 500;

export function useDelayedPending(isPending: boolean) {
  const [isShown, setIsShown] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (isPending && !isShown) {
      const timer = setTimeout(() => {
        shownAt.current = Date.now();
        setIsShown(true);
      }, pendingMs);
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
  return Math.max(0, shownAt + pendingMinMs - Date.now());
}
