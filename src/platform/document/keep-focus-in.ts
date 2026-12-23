export function keepFocusIn(element: HTMLElement | null) {
  // Called before what has focus goes, as a field's buttons giving way to a spinner.
  if (element?.contains(document.activeElement)) element.focus();
}
