import { cn } from "cn";
import * as React from "react";

type Props = {
  src: string | null;
  icon: React.ReactNode;
  size?: "lg" | "xl";
};

const sizes = { lg: "size-10", xl: "size-16" };

function Thumbnail({ src, icon, size = "lg" }: Props) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const showsImage = src !== null && src !== failedSrc;

  return (
    <div
      data-slot="thumbnail"
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted text-muted-foreground [&_svg]:size-5",
        sizes[size],
      )}
    >
      {showsImage ? (
        <img
          src={src}
          alt=""
          className="size-full object-contain"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        icon
      )}
    </div>
  );
}

export { Thumbnail };
