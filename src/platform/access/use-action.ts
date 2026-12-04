import type { Permission } from "@cantilevr/lume-api-client";

type Mutation<Variables, Result> = {
  mutateAsync: (variables: Variables) => Promise<Result>;
  isPending: boolean;
  error: unknown;
};

type Options<Variables, Result> = {
  permission: Permission;
  mutation: Mutation<Variables, Result>;
  onDone?: (result: Result, variables: Variables) => unknown;
};

export type ActionOf<Variables, Result = unknown> = {
  run: (variables: Variables) => Promise<Result>;
  permission: Permission;
  pending: boolean;
  error: unknown;
};

export function useAction<Variables, Result>({
  permission,
  mutation,
  onDone,
}: Options<Variables, Result>): ActionOf<Variables, Result> {
  async function run(variables: Variables) {
    const result = await mutation.mutateAsync(variables);
    await onDone?.(result, variables);
    return result;
  }

  return { run, permission, pending: mutation.isPending, error: mutation.error };
}
