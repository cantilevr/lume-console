import { useTranslation } from "react-i18next";
import { SignOutButton } from "./sign-out-button";
import { useMe } from "@/features/identity";
import { BarPage } from "@/ui/bar-page";

type Props = {
  children: React.ReactNode;
};

export function OutsideShellPage({ children }: Props) {
  const { t } = useTranslation("platform");
  const me = useMe();

  return (
    <BarPage brand={t("lume")} aside={me.email} action={<SignOutButton variant="ghost" />}>
      {children}
    </BarPage>
  );
}
