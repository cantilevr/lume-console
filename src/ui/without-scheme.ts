// An address as people read it: without "https://".
function withoutScheme(href: string) {
  return href.replace(/^https?:\/\//, "");
}

export { withoutScheme };
