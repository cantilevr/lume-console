import { Wine as Bottle } from "lucide-react";
import type { Wine } from "@/features/cellar/api/use-wines";
import { Thumbnail } from "@/ui/thumbnail";

type Props = {
  wine: Wine;
};

export function WineThumbnail({ wine }: Props) {
  return <Thumbnail src={wine.photoUrl} icon={<Bottle />} />;
}
