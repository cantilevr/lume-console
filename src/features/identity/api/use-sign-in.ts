import {
  LumeApiError,
  permissionOf,
  useSignIn as useSignInMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAction } from "@/platform/access/use-action";

let heldToken: string | null = null;

export function holdSignInToken(hash: string) {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("token");
  if (!token) return false;

  heldToken = token;
  return true;
}

export function heldSignInToken() {
  return heldToken;
}

export function releaseSignInToken() {
  heldToken = null;
}

export function useSignIn() {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.signIn,
    mutation: useSignInMutation(),
    onDone: () => queryClient.clear(),
  });

  return { ...action, run: (token: string) => action.run({ data: { token } }) };
}

export function isDeadLink(error: unknown) {
  return error instanceof LumeApiError && error.code === "identity.link.invalid";
}
