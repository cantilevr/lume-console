import { LumeApiError } from "@cantilevr/lume-api-client";
import * as Sentry from "@sentry/react";
import { useQuery } from "@tanstack/react-query";
import { anAccount } from "@test/builders/account";
import { renderInAccount } from "@test/platform/access/in-account";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { accessibilityViolations } from "@/platform/testing/accessibility";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";

let sent: Sentry.ErrorEvent[] = [];

beforeAll(() => {
  Sentry.init({
    dsn: "https://public@o0.ingest.de.sentry.io/0",
    defaultIntegrations: false,
    beforeSend: (event) => {
      sent.push(event);
      return null;
    },
  });
});

beforeEach(() => {
  sent = [];
});

function Page() {
  return <h1>Details</h1>;
}

function throwing(error: unknown) {
  return function Broken(): React.ReactNode {
    throw error;
  };
}

function failingToLoad(error: unknown, { times = Infinity } = {}) {
  let failed = 0;
  return async () => {
    if (failed >= times) return;
    failed += 1;
    throw error;
  };
}

function queryingPage(answer: () => Promise<string>) {
  return (): React.ReactNode => {
    const query = useQuery({ queryKey: ["page"], queryFn: answer, throwOnError: true });

    return <h1>{query.data ?? "Loading"}</h1>;
  };
}

describe("PageError", () => {
  it("shows This page couldn't load where the page would be, with the reference", async () => {
    // when
    renderInAccount(anAccount(), Page, {
      load: failingToLoad(
        new LumeApiError({ status: 500, code: "server.error", traceId: TRACE_ID }),
      ),
    });

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "This page couldn't load." }),
    ).toBeDefined();
    expect(screen.getByText("Check your connection and try again.")).toBeDefined();
    expect(screen.getByText("4bf92f35")).toBeDefined();
    expect(screen.getByRole("main").contains(screen.getByRole("heading"))).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows no reference when there was no answer", async () => {
    // when
    renderInAccount(anAccount(), Page, {
      load: failingToLoad(
        new LumeApiError({ status: null, code: "client.api.unreachable", traceId: null }),
      ),
    });

    // then
    expect(await screen.findByRole("heading", { name: "This page couldn't load." })).toBeDefined();
    expect(screen.queryByText("Reference")).toBeNull();
  });

  it("loads the page again on Try again", async () => {
    // given
    const user = userEvent.setup();
    renderInAccount(anAccount(), Page, {
      load: failingToLoad(
        new LumeApiError({ status: 503, code: "server.unavailable", traceId: TRACE_ID }),
        {
          times: 1,
        },
      ),
    });

    // when
    await user.click(await screen.findByRole("button", { name: "Try again" }));

    // then
    expect(await screen.findByRole("heading", { name: "Details" })).toBeDefined();
  });

  it("asks again, on Try again, for what the page itself failed to load", async () => {
    // given
    const user = userEvent.setup();
    let asked = 0;
    const answer = async () => {
      asked += 1;
      if (asked === 1)
        throw new LumeApiError({ status: 503, code: "server.unavailable", traceId: TRACE_ID });
      return "Details";
    };
    renderInAccount(anAccount(), queryingPage(answer));

    // when
    await user.click(await screen.findByRole("button", { name: "Try again" }));

    // then
    expect(await screen.findByRole("heading", { name: "Details" })).toBeDefined();
  });

  it("shows Something went wrong for a bug in Console, with Reload, and sends it to Sentry", async () => {
    // when
    renderInAccount(anAccount(), throwing(new TypeError("a bug")));

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "Something went wrong on this page." }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Reload" })).toBeDefined();
    await Sentry.flush();
    await waitFor(() =>
      expect(sent.map((event) => event.exception?.values?.[0]?.value)).toContain("a bug"),
    );
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("sends a failure from the API to no one", async () => {
    // when
    renderInAccount(anAccount(), Page, {
      load: failingToLoad(
        new LumeApiError({ status: 500, code: "server.error", traceId: TRACE_ID }),
      ),
    });

    // then
    await screen.findByRole("heading", { name: "This page couldn't load." });
    await Sentry.flush();
    expect(sent).toEqual([]);
  });
});
