import "@/ui/index.css";

export type Pointer = "mouse" | "touch";

export const pointers: { pointer: Pointer; height: number }[] = [
  { pointer: "mouse", height: 36 },
  { pointer: "touch", height: 44 },
];

export function setPointer(pointer: Pointer) {
  document.documentElement.dataset.pointer = pointer;
}

export function heightOf(element: Element) {
  return element.getBoundingClientRect().height;
}

export function widthOf(element: Element) {
  return element.getBoundingClientRect().width;
}
