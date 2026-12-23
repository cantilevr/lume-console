export function watchPointer() {
  const coarse = window.matchMedia("(pointer: coarse)");
  const setPointer = () => {
    document.documentElement.dataset.pointer = coarse.matches ? "touch" : "mouse";
  };

  setPointer();
  coarse.addEventListener("change", setPointer);

  return () => coarse.removeEventListener("change", setPointer);
}
