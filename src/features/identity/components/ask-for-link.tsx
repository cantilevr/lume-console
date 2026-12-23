import { CircleAlert } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AcceptTerms } from "./accept-terms";
import type { Sent } from "./check-email";
import { LanguageLinks } from "./language-links";
import {
  signInLinkSchema,
  useRequestSignInLink,
} from "@/features/identity/api/use-request-sign-in-link";
import type { SignInLinkRequest } from "@/features/identity/model/sign-in-link";
import { useFocusOnMount } from "@/platform/document/use-focus-on-mount";
import { FormAlert } from "@/platform/errors/form-alert";
import { LumeForm } from "@/platform/forms/lume-form";
import { TextField } from "@/platform/forms/text-field";
import { type LumeFormState, useLumeForm } from "@/platform/forms/use-lume-form";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Alert, AlertDescription } from "@/ui/alert";
import { Button } from "@/ui/button";
import { CardPage } from "@/ui/card-page";
import { Field } from "@/ui/field";

type Props = {
  email: string;
  authorizationId: string | undefined;
  isDead: boolean;
  isEnded: boolean;
  focusesEmail: boolean;
  onSent: (sent: Sent) => void;
};

export function AskForLink({
  email,
  authorizationId,
  isDead,
  isEnded,
  focusesEmail,
  onSent,
}: Props) {
  const { t } = useTranslation("identity");
  const request = useRequestSignInLink();
  const form = useLumeForm({
    schema: signInLinkSchema,
    defaults: { email },
    action: { run: send, pending: request.pending },
    unreachableText: t("linkRequestFailed"),
  });
  const showsSpinner = useDelayedPending(form.isSaving);

  useFocusOnEmail(form, focusesEmail);

  const titleRef = useFocusOnMount<HTMLHeadingElement>();
  const header = isDead
    ? { icon: <CircleAlert />, title: t("deadTitle"), titleRef, description: t("deadBody") }
    : { title: t("signInTitle"), description: t("signInHint") };

  async function send(values: SignInLinkRequest) {
    const seconds = await request.run({ ...values, authorization: authorizationId });
    onSent({ email: values.email, seconds });
  }

  return (
    <CardPage {...header} finePrint={<AcceptTerms />} smallPrint={<LanguageLinks />}>
      <LumeForm form={form}>
        <FormAlert failure={form.failure} />
        {isEnded && (
          <Alert>
            <CircleAlert />
            <AlertDescription>{t("sessionEnded")}</AlertDescription>
          </Alert>
        )}
        <TextField
          form={form}
          name="email"
          type="email"
          autoComplete="email"
          label={t("email")}
          placeholder={t("emailPlaceholder")}
        />
        <Field>
          <Button type="submit" isPending={form.isSaving} showsSpinner={showsSpinner}>
            {t("emailMe")}
          </Button>
        </Field>
      </LumeForm>
    </CardPage>
  );
}

function useFocusOnEmail(form: LumeFormState<SignInLinkRequest>, focusesEmail: boolean) {
  const { setFocus } = form.methods;

  useEffect(() => {
    if (focusesEmail) setFocus("email");
  }, [setFocus, focusesEmail]);
}
