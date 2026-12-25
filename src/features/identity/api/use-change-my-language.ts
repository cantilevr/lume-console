import { getGetMeQueryKey, permissionOf, useChangeMe } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import i18next from "i18next";
import { toast } from "sonner";
import { meQuery } from "./use-me";
import { useAction } from "@/platform/access/use-action";
import { isSignedOut } from "@/platform/api/session";
import { changeLanguage, type Language } from "@/platform/i18n/language";

export function useChangeMyLanguage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const action = useAction({
    permission: permissionOf.changeMe,
    mutation: useChangeMe(),
    onDone: (me) => queryClient.setQueryData(getGetMeQueryKey(), me),
  });

  async function run(language: Language) {
    const saved = queryClient.getQueryData(meQuery().queryKey)?.language;
    if (action.pending || language === saved) return;

    await switchTo(language);
    void router.invalidate();
    try {
      await action.run({ data: { language } });
    } catch (error) {
      if (saved) await switchTo(saved);
      if (isSignedOut(error)) return;
      void router.invalidate();
      toast.error(i18next.t("languageFailed", { ns: "identity" }), { id: "language-failed" });
    }
  }

  async function switchTo(language: Language) {
    queryClient.setQueryData(meQuery().queryKey, (me) => me && { ...me, language });
    await changeLanguage(language);
  }

  return { ...action, run };
}
