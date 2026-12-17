import { WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AcceptTerms } from "./accept-terms";
import { LanguageLinks } from "./language-links";
import { useFocusOnMount } from "@/platform/document/use-focus-on-mount";
import { Reference } from "@/platform/errors/reference";
import { Button } from "@/ui/button";
import { CardPage } from "@/ui/card-page";
import { Field, FieldGroup } from "@/ui/field";

type Props = {
  traceId: string | null;
  onTryAgain: () => void;
};

export function SignInFailed({ traceId, onTryAgain }: Props) {
  const { t } = useTranslation("identity");
  const { t: tPlatform } = useTranslation("platform");
  const titleRef = useFocusOnMount<HTMLHeadingElement>();

  return (
    <CardPage
      icon={<WifiOff />}
      title={t("failedTitle")}
      titleRef={titleRef}
      description={t("failedBody")}
      finePrint={<AcceptTerms />}
      smallPrint={<LanguageLinks />}
    >
      <FieldGroup>
        <Field>
          <Button onClick={onTryAgain}>{tPlatform("tryAgain")}</Button>
          {traceId && <Reference traceId={traceId} />}
        </Field>
      </FieldGroup>
    </CardPage>
  );
}
