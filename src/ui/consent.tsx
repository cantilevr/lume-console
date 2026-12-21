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

export { Consent, ConsentLine, ConsentQuestion };
