import { describe, expect, it } from "vitest";
import { renderAdmin } from "./html";
import type { AppConfig } from "./types";

const config: AppConfig = {
  templates: [
    {
      id: "tpl-1",
      remark: "VLESS Edge",
      protocol: "vless",
      host: "origin.example.com",
      sni: "origin.example.com",
      port: 443,
      uuid: "00000000-0000-4000-8000-000000000000",
      password: "",
      path: "/ws",
      tls: true,
      network: "ws",
      ech: ""
    }
  ],
  groups: [
    {
      id: "group-1",
      name: "CF Preferred",
      ipText: "1.1.1.1",
      ips: [{ host: "1.1.1.1", port: undefined, raw: "1.1.1.1" }],
      templateIds: ["tpl-1"],
      subscriptionToken: "sub-token",
      updatedAt: "2026-05-06T00:00:00.000Z"
    }
  ],
  updatedAt: "2026-05-06T00:00:00.000Z"
};

describe("renderAdmin", () => {
  it("opens saved templates and saved IP groups by default", () => {
    const html = renderAdmin(config, "https://example.com/admin");

    expect(html).toContain(
      '<details class="fold" open>\n    <summary><span class="fold-title"><span>\u5df2\u4fdd\u5b58\u7684\u8282\u70b9\u6a21\u677f'
    );
    expect(html).toContain(
      '<details class="fold" open>\n    <summary><span class="fold-title"><span>\u5df2\u4fdd\u5b58\u7684 IP \u5206\u7ec4'
    );
  });

  it("renders collapse controls for each saved template and IP group card", () => {
    const html = renderAdmin(config, "https://example.com/admin");

    expect(html.match(/<button class="panel-toggle"/g) ?? []).toHaveLength(2);
    expect(html).toContain('aria-label="\u6536\u8d77"');
  });
});
