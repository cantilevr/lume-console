import { useRef } from "react";
import { Button } from "@/ui/button";

type Props = Omit<React.ComponentProps<typeof Button>, "type" | "onClick" | "asChild"> & {
  accept: string;
  onPick: (file: File) => void;
};

function FileButton({ accept, onPick, children, ...props }: Props) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <Button type="button" {...props} onClick={() => input.current?.click()}>
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onPick(file);
        }}
      />
    </>
  );
}

export { FileButton };
