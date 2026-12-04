type Props = {
  children: React.ReactNode;
};

function Page({ children }: Props) {
  return <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 py-4">{children}</div>;
}

export { Page };
