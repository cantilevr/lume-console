type Props = {
  children: React.ReactNode;
};

function Consent({ children }: Props) {
  return (
    <div data-slot="consent" className="flex flex-col gap-4 text-sm">
      {children}
    </div>
  );
}

function ConsentQuestion({ children }: Props) {
  return <p className="font-medium">{children}</p>;
}

function ConsentLine({ children }: Props) {
  return <p className="text-muted-foreground">{children}</p>;
}

function ConsentActions({ children }: Props) {
  return <div className="flex gap-2 *:flex-1">{children}</div>;
}

export { Consent, ConsentActions, ConsentLine, ConsentQuestion };
