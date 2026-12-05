import { useTranslation } from "react-i18next";
import { Reference } from "./reference";
import { FailureAlert } from "@/ui/failure-alert";
import { NoticeAlert } from "@/ui/notice-alert";

export type Failure = {
  text: string;
  reference: string | null;
  loadLatest?: () => Promise<void>;
};

type Props = {
  failure: Failure | null;
};

export function FormAlert({ failure }: Props) {
  const { t } = useTranslation("platform");
  if (!failure) return null;
  if (failure.loadLatest)
    return (
      <NoticeAlert
        message={failure.text}
        action={t("loadLatest")}
        onAction={() => void failure.loadLatest?.()}
      />
    );
  return (
    <FailureAlert
      message={failure.text}
      footer={failure.reference && <Reference traceId={failure.reference} align="start" />}
    />
  );
}
