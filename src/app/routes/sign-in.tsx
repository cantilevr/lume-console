import { createFileRoute, redirect } from "@tanstack/react-router";
import i18next from "i18next";
import {
  heldSignInToken,
  holdSignInToken,
  isAuthorizationId,
  isSignedIn,
  SignInPage,
  type SignInSearch,
} from "@/features/identity";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/sign-in")({
  validateSearch: (search): SignInSearch => ({
    authorization: isAuthorizationId(search.authorization) ? search.authorization : undefined,
    ended: search.ended === undefined ? undefined : true,
  }),
  beforeLoad: async ({ context, location, search: { authorization } }) => {
    if (holdSignInToken(location.hash)) {
      throw redirect({ to: "/sign-in", search: { authorization }, replace: true });
    }
    const signInToken = heldSignInToken();
    if (!signInToken && (await isSignedIn(context.queryClient))) {
      throw redirect(authorization ? { to: "/connect", search: { authorization } } : { to: "/" });
    }
    return { signInToken };
  },
  head: () => ({ meta: [{ title: `${i18next.t("signInPage", { ns: "identity" })} · lume` }] }),
  pendingComponent: PageSpinner,
  component: SignInRoute,
});

function SignInRoute() {
  const { authorization, ended } = Route.useSearch();
  const token = Route.useRouteContext({ select: (context) => context.signInToken });
  return <SignInPage token={token} authorizationId={authorization} isEnded={ended === true} />;
}
