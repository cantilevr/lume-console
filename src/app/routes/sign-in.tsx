import { createFileRoute, redirect } from "@tanstack/react-router";
import i18next from "i18next";
import { heldSignInToken, holdSignInToken, isSignedIn, SignInPage } from "@/features/identity";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/sign-in")({
  beforeLoad: async ({ context, location }) => {
    if (holdSignInToken(location.hash)) throw redirect({ to: "/sign-in", replace: true });
    if (heldSignInToken()) return;
    if (await isSignedIn(context.queryClient)) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: `${i18next.t("signInPage", { ns: "identity" })} · lume` }] }),
  pendingComponent: PageSpinner,
  component: SignInRoute,
});

function SignInRoute() {
  const search = Route.useSearch();
  return <SignInPage isEnded={"ended" in search} />;
}
