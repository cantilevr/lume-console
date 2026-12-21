import { describe, expect, it } from "vitest";
import { mcpAddressOf } from "@/features/identity/model/connected-agent";

describe("mcpAddressOf", () => {
  it.each([
    ["the API's own address", "https://api.lumeserve.com", "https://api.lumeserve.com/mcp"],
    [
      "the API's address ending in a slash",
      "https://api.lumeserve.com/",
      "https://api.lumeserve.com/mcp",
    ],
    ["a path on Console's own origin", "/api", "https://console.lumeserve.com/api/mcp"],
    ["no address, Console's own origin", undefined, "https://console.lumeserve.com/mcp"],
  ])("is /mcp after %s", (_, apiUrl, address) => {
    // when
    const mcp = mcpAddressOf(apiUrl, "https://console.lumeserve.com");

    // then
    expect(mcp).toBe(address);
  });
});
