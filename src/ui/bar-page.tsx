type Props = {
  brand: string;
  aside: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
};

function BarPage({ brand, aside, action, children }: Props) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between border-b px-6">
        <span className="font-semibold tracking-tight">{brand}</span>
        <span className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{aside}</span>
          {action}
        </span>
      </header>
      <main className="flex flex-1 flex-col overflow-auto p-6">{children}</main>
    </div>
  );
}

export { BarPage };
