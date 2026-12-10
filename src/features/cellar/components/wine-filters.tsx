import { useTranslation } from "react-i18next";
import { type WineStatus, wineStatusOf } from "@/features/cellar/api/use-wines";
import { ToggleGroup, ToggleGroupItem } from "@/ui/toggle-group";

type Props = {
  status: WineStatus | undefined;
  onStatusChange: (status: WineStatus | undefined) => void;
};

const all = "ALL";

export function WineFilters({ status, onStatusChange }: Props) {
  const { t } = useTranslation("cellar");
  return (
    <ToggleGroup
      label={t("status")}
      variant="outline"
      value={status ?? all}
      onValueChange={(chosen) => onStatusChange(wineStatusOf(chosen))}
    >
      <ToggleGroupItem value={all}>{t("all")}</ToggleGroupItem>
      <ToggleGroupItem value="DRAFT">{t("drafts")}</ToggleGroupItem>
      <ToggleGroupItem value="PUBLISHED">{t("published")}</ToggleGroupItem>
    </ToggleGroup>
  );
}
