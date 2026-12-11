import { Wine as Bottle } from "lucide-react";
import type { Wine } from "@/features/cellar/api/use-wines";
import { Thumbnail } from "@/ui/thumbnail";

type Props = {
  wine: Wine;
  size?: "lg" | "xl";
};

export function WineThumbnail({ wine, size }: Props) {
  return <Thumbnail src={wine.photoUrl} icon={<Bottle />} size={size} />;
}
