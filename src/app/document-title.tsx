import { type AnyRouteMatch, useMatches, useRouter } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

type TitleHead = (context: { match: AnyRouteMatch; params: unknown }) => {
  meta: { title: string }[];
};

export function DocumentTitle() {
  useTranslation();
  const router = useRouter();
  const matches = useMatches();

  const titled = shown(matches).findLast((match) => match.meta !== undefined);
  if (!titled) return null;

  const head = router.routesById[titled.routeId].options.head as TitleHead;
  const { meta } = head({ match: titled, params: titled.params });

  return <title>{meta[0].title}</title>;
}

function shown<Match extends AnyRouteMatch>(matches: Match[]) {
  const last = matches.findIndex((match) => match.status !== "success" || match._notFound);
  return last === -1 ? matches : matches.slice(0, last + 1);
}
