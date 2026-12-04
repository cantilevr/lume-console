import { useTranslation } from "react-i18next";
import { useMe } from "@/features/identity";
import { BarPage } from "@/ui/bar-page";

type Props = {
  children: React.ReactNode;
};

export function OutsideShellPage({ children }: Props) {
  const { t } = useTranslation("platform");
  const me = useMe();
  return (
    <BarPage brand={t("lume")} aside={me.email}>
      {children}
    </BarPage>
  );
}
