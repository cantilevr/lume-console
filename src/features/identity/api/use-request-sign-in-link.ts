import {
  LumeApiError,
  permissionOf,
  type RequestSignInLinkRequest,
  schemas,
  useRequestSignInLink as useRequestSignInLinkMutation,
} from "@cantilevr/lume-api-client";
import { useAction } from "@/platform/access/use-action";

export type SignInLinkRequest = RequestSignInLinkRequest;

export const signInLinkSchema = schemas.RequestSignInLinkBody;

const secondsBetweenLinks = 60;

export function useRequestSignInLink() {
  const action = useAction({
    permission: permissionOf.requestSignInLink,
    mutation: useRequestSignInLinkMutation({ request: { retry: false } }),
  });

  async function run(request: SignInLinkRequest) {
    try {
      await action.run({ data: request });
      return secondsBetweenLinks;
    } catch (error) {
      if (isTooSoon(error)) return retryAfterOf(error);
      throw error;
    }
  }

  return { ...action, run };
}

function isTooSoon(error: unknown): error is LumeApiError {
  return error instanceof LumeApiError && error.code === "identity.link.too_soon";
}

function retryAfterOf(error: LumeApiError) {
  const { retryAfter } = error.params;
  return typeof retryAfter === "number" ? retryAfter : secondsBetweenLinks;
}
