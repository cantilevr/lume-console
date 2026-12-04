import { useTranslation } from "react-i18next";
import { LanguageLinks } from "./language-links";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { CardPage } from "@/ui/card-page";
import { SpinnerStatus } from "@/ui/spinner-status";

export function SigningIn() {
  const { t } = useTranslation("identity");
  const isShown = useDelayedPending(true);

  return (
    <CardPage smallPrint={<LanguageLinks />}>
      <SpinnerStatus label={t("signingIn")} isShown={isShown} />
    </CardPage>
  );
}
