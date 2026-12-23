import { useBlocker } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { type Question, useAskedToLeave } from "./leaving";
import { ConfirmDialog } from "@/ui/confirm-dialog";

type Props = {
  isChanged: boolean;
};

export function LeaveGuard({ isChanged }: Props) {
  const { t } = useTranslation("platform");
  const question = useQuestion(isChanged);

  return (
    <ConfirmDialog
      isOpen={question !== null}
      title={t("leaveTitle")}
      description={t("leaveBody")}
      confirm={t("discard")}
      cancel={t("keepEditing")}
      onConfirm={() => question?.leave()}
      onCancel={() => question?.stay()}
    />
  );
}

function useQuestion(isChanged: boolean): Question | null {
  const blocker = useBlocker({
    shouldBlockFn: () => isChanged,
    enableBeforeUnload: () => isChanged,
    withResolver: true,
  });
  const asked = useAskedToLeave(isChanged);

  if (blocker.status === "blocked") return { leave: blocker.proceed, stay: blocker.reset };
  return asked;
}
