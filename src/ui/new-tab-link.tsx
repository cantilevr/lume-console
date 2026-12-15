type Props = {
  href?: string;
  children?: React.ReactNode;
};

function NewTabLink({ href, children }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline underline-offset-4 hover:text-foreground"
    >
      {children}
    </a>
  );
}

export { NewTabLink };
