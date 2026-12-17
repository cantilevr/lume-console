function withoutScheme(href: string) {
  return href.replace(/^https?:\/\//, "");
}

export { withoutScheme };
