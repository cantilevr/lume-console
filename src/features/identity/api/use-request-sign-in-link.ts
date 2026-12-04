import {
  LumeApiError,
  type RequestSignInLinkRequest,
  schemas,
  useRequestSignInLink as useRequestSignInLinkMutation,
} from "@cantilevr/lume-api-client";

export type SignInLinkRequest = RequestSignInLinkRequest;

export const signInLinkSchema = schemas.RequestSignInLinkBody;

const secondsBetweenLinks = 60;

export function useRequestSignInLink() {
  const mutation = useRequestSignInLinkMutation({ request: { retry: false } });

  async function run(request: SignInLinkRequest) {
    try {
      await mutation.mutateAsync({ data: request });
      return secondsBetweenLinks;
    } catch (error) {
      if (isTooSoon(error)) return retryAfterOf(error);
      throw error;
    }
  }

  return { run, pending: mutation.isPending };
}

function isTooSoon(error: unknown): error is LumeApiError {
  return error instanceof LumeApiError && error.code === "identity.link.too_soon";
}

function retryAfterOf(error: LumeApiError) {
  const { retryAfter } = error.params;
  return typeof retryAfter === "number" ? retryAfter : secondsBetweenLinks;
}
