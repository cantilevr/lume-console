import { Slot } from "radix-ui";

type Props = {
  children: React.ReactNode;
};

function TextLink({ children }: Props) {
  return (
    <Slot.Root className="text-sm text-foreground underline underline-offset-4 hover:text-foreground/80">
      {children}
    </Slot.Root>
  );
}

export { TextLink };
