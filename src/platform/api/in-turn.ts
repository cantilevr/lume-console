import type { QueryClient, QueryKey } from "@tanstack/react-query";

const lanes = new WeakMap<QueryClient, Map<string, Promise<void>>>();

// Runs work once every earlier work on the same key has settled, so each reads what the one before answered.
export function inTurn<Result>(
  queryClient: QueryClient,
  key: QueryKey,
  work: () => Promise<Result>,
): Promise<Result> {
  const byKey = lanes.get(queryClient) ?? new Map<string, Promise<void>>();
  lanes.set(queryClient, byKey);
  const name = JSON.stringify(key);
  const before = byKey.get(name);
  const turn = afterTurn(before, work);
  const settled = settledOf(turn);
  byKey.set(name, settled);
  void leave(byKey, name, settled);
  return turn;
}

async function afterTurn<Result>(before: Promise<void> | undefined, work: () => Promise<Result>) {
  await before;
  return work();
}

async function settledOf(turn: Promise<unknown>) {
  try {
    await turn;
  } catch {
    // The work's own caller hears of its failure; the next work only waits for it.
  }
}

async function leave(byKey: Map<string, Promise<void>>, name: string, settled: Promise<void>) {
  await settled;
  if (byKey.get(name) === settled) byKey.delete(name);
}
