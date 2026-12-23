import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { reportBug } from "./sentry";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

type Props = {
  error: unknown;
};

export function PageBug({ error }: Props) {
  const { t } = useTranslation("platform");

  useEffect(() => reportBug(error), [error]);

  return (
    <PageMessage
      isPageTitle
      icon={<RotateCw />}
      title={t("pageBug")}
      action={<Button onClick={() => window.location.reload()}>{t("reload")}</Button>}
    />
  );
}
