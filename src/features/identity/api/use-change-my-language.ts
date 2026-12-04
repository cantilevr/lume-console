import {
  getGetMeQueryKey,
  type MeResponse,
  permissionOf,
  useChangeMe,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import i18next from "i18next";
import { toast } from "sonner";
import { useAction } from "@/platform/access/use-action";
import { isSignedOut } from "@/platform/api/session";
import { changeLanguage, type Language } from "@/platform/i18n/language";

export function useChangeMyLanguage() {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.changeMe,
    mutation: useChangeMe(),
    onDone: (me) => queryClient.setQueryData(getGetMeQueryKey(), me),
  });

  async function run(language: Language) {
    if (action.pending) return;
    const saved = queryClient.getQueryData<MeResponse>(getGetMeQueryKey())?.language;
    await changeLanguage(language);
    try {
      await action.run({ data: { language } });
    } catch (error) {
      if (isSignedOut(error)) return;
      if (saved) await changeLanguage(saved);
      toast.error(i18next.t("languageFailed", { ns: "identity" }), { id: "language-failed" });
    }
  }

  return { ...action, run };
}
