import { Link } from "@tanstack/react-router";
import { FileQuestion } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

export function NotFoundPage() {
  const { t } = useTranslation("platform");
  return (
    <PageMessage
      fillsScreen
      icon={<FileQuestion />}
      title={t("notFoundTitle")}
      description={t("notFoundBody")}
      action={
        <Button variant="outline" asChild>
          <Link to="/">{t("goToLume")}</Link>
        </Button>
      }
    />
  );
}
