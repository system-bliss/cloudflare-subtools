import { describe, expect, it } from "vitest";
import { parseIpList } from "./ip";

describe("parseIpList", () => {
  it("normalizes IPv4, IPv4 with port, IPv6, and bracketed IPv6 with port", () => {
    const parsed = parseIpList(`
      1.1.1.1
      1.0.0.1:8443
      2606:4700:4700::1111
      [2606:4700:4700::1001]:2053
    `);

    expect(parsed).toEqual([
      { host: "1.1.1.1", port: undefined, raw: "1.1.1.1" },
      { host: "1.0.0.1", port: 8443, raw: "1.0.0.1:8443" },
      { host: "2606:4700:4700::1111", port: undefined, raw: "2606:4700:4700::1111" },
      { host: "2606:4700:4700::1001", port: 2053, raw: "[2606:4700:4700::1001]:2053" }
    ]);
  });

  it("rejects invalid addresses and invalid ports with line numbers", () => {
    expect(() => parseIpList("1.1.1.1:abc\n[2606:4700::1]:70000")).toThrow(
      "Line 1"
    );
  });
});
