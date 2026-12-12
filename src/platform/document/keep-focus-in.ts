/** Moves focus to the element when it's inside it, before what has it goes: a field whose buttons give way to a spinner. */
export function keepFocusIn(element: HTMLElement | null) {
  if (element?.contains(document.activeElement)) element.focus();
}
