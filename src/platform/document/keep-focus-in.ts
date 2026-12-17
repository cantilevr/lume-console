// Call before what has focus goes, as a field's buttons giving way to a spinner.
export function keepFocusIn(element: HTMLElement | null) {
  if (element?.contains(document.activeElement)) element.focus();
}
