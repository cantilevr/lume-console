import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { inTurn } from "@/platform/api/in-turn";

function aWork(name: string, done: string[]) {
  let finish = () => {};
  let fail = () => {};
  const finished = new Promise<void>((resolve, reject) => {
    finish = resolve;
    fail = () => reject(new Error(name));
  });

  const work = async () => {
    done.push(`${name} starts`);
    await finished;
    done.push(`${name} ends`);
    return name;
  };

  return { work, finish, fail };
}

describe("inTurn", () => {
  it("starts work on a key once the work before it on that key has finished", async () => {
    // given
    const queryClient = new QueryClient();
    const done: string[] = [];
    const first = aWork("first", done);
    const second = aWork("second", done);

    // when
    const firstTurn = inTurn(queryClient, ["wine", 1], first.work);
    const secondTurn = inTurn(queryClient, ["wine", 1], second.work);
    await Promise.resolve();
    first.finish();
    await firstTurn;
    second.finish();

    // then
    await expect(secondTurn).resolves.toBe("second");
    expect(done).toEqual(["first starts", "first ends", "second starts", "second ends"]);
  });

  it("starts the next work once the one before it fails, which still fails", async () => {
    // given
    const queryClient = new QueryClient();
    const done: string[] = [];
    const first = aWork("first", done);
    const second = aWork("second", done);

    // when
    const firstTurn = inTurn(queryClient, ["wine", 1], first.work);
    const secondTurn = inTurn(queryClient, ["wine", 1], second.work);
    second.finish();
    await Promise.resolve();
    expect(done).toEqual(["first starts"]);
    first.fail();

    // then
    await expect(firstTurn).rejects.toThrow("first");
    await expect(secondTurn).resolves.toBe("second");
    expect(done).toEqual(["first starts", "second starts", "second ends"]);
  });

  it("doesn't wait on work on another key", async () => {
    // given
    const queryClient = new QueryClient();
    const done: string[] = [];
    const first = aWork("first", done);
    const other = aWork("other", done);

    // when
    void inTurn(queryClient, ["wine", 1], first.work);
    const otherTurn = inTurn(queryClient, ["wine", 2], other.work);
    other.finish();

    // then
    await expect(otherTurn).resolves.toBe("other");
    expect(done).toEqual(["first starts", "other starts", "other ends"]);
  });
});
