import { cn } from "cn";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";

type Props = {
  src: string | null;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
};

const sizes = { sm: "size-6", md: "size-8", lg: "size-10", xl: "size-16" };

function LogoAvatar({ src, name, size = "lg" }: Props) {
  return (
    <Avatar className={cn(sizes[size], "rounded-md")}>
      {src && <AvatarImage src={src} alt="" className="rounded-md" />}
      <AvatarFallback
        aria-hidden
        className={cn("rounded-md", size === "sm" && "text-xs", size === "xl" && "text-lg")}
      >
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  );
}

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export { LogoAvatar };
