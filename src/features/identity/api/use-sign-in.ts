import { LumeApiError, useSignIn as useSignInMutation } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";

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
  const mutation = useSignInMutation();

  async function run(token: string) {
    await mutation.mutateAsync({ data: { token } });
    queryClient.clear();
  }

  return { run, pending: mutation.isPending };
}

export function isDeadLink(error: unknown) {
  return error instanceof LumeApiError && error.code === "identity.link.invalid";
}
