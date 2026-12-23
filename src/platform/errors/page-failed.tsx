import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Reference } from "./reference";
import { referenceOf } from "./reference-of";
import type { LumeApiError } from "@/platform/api/failures";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

type Props = {
  error: LumeApiError;
  fillsScreen?: boolean;
};

export function PageFailed({ error, fillsScreen = false }: Props) {
  const { t } = useTranslation("platform");
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();
  const traceId = referenceOf(error);

  return (
    <PageMessage
      fillsScreen={fillsScreen}
      isPageTitle
      icon={<TriangleAlert />}
      title={t("pageFailed")}
      description={t("checkConnection")}
      action={
        <Button
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          {t("tryAgain")}
        </Button>
      }
      footer={traceId && <Reference traceId={traceId} />}
    />
  );
}
