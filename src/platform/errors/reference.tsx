import { useTranslation } from "react-i18next";
import { CopyableId } from "@/ui/copyable-id";

type Props = {
  traceId: string;
  align?: "center" | "start";
};

export function Reference({ traceId, align }: Props) {
  const { t } = useTranslation("platform");
  return (
    <CopyableId
      label={t("reference")}
      value={traceId}
      copyLabel={t("copyReference")}
      copiedLabel={t("copied")}
      align={align}
    />
  );
}
