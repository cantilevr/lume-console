import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";

type Props = {
  src: string | null;
  fallback: string;
};

function LogoAvatar({ src, fallback }: Props) {
  return (
    <Avatar className="size-10 rounded-md">
      {src && <AvatarImage src={src} alt="" className="rounded-md" />}
      <AvatarFallback className="rounded-md">{fallback}</AvatarFallback>
    </Avatar>
  );
}

export { LogoAvatar };
