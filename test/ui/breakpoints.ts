import "@/ui/index.css";

function pixelsOf(rem: string) {
  return parseFloat(rem) * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

export function eitherSideOf(rem: string) {
  const at = pixelsOf(rem);
  return [
    { width: at - 1, isPast: false },
    { width: at, isPast: true },
  ];
}
