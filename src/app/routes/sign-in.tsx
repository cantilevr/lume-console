import { createFileRoute, redirect } from "@tanstack/react-router";
import i18next from "i18next";
import { heldSignInToken, holdSignInToken, isSignedIn, SignInPage } from "@/features/identity";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/sign-in")({
  beforeLoad: async ({ context, location }) => {
    if (holdSignInToken(location.hash)) throw redirect({ to: "/sign-in", replace: true });
    const signInToken = heldSignInToken();
    if (!signInToken && (await isSignedIn(context.queryClient))) throw redirect({ to: "/" });
    return { signInToken };
  },
  head: () => ({ meta: [{ title: `${i18next.t("signInPage", { ns: "identity" })} · lume` }] }),
  pendingComponent: PageSpinner,
  component: SignInRoute,
});

function SignInRoute() {
  const search = Route.useSearch();
  const token = Route.useRouteContext({ select: (context) => context.signInToken });
  return <SignInPage token={token} isEnded={"ended" in search} />;
}
