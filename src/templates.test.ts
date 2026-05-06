import { describe, expect, it } from "vitest";
import { validateTemplate } from "./templates";
import type { NodeTemplate } from "./types";

const baseTemplate: Omit<NodeTemplate, "protocol"> = {
  id: "tpl-1",
  remark: "edge",
  port: 443,
  uuid: "00000000-0000-4000-8000-000000000000",
  password: "",
  host: "example.com",
  sni: "example.com",
  path: "/ws",
  tls: true,
  network: "ws",
  ech: ""
};

describe("validateTemplate", () => {
  it("accepts vless and vmess templates with UUID credentials", () => {
    expect(
      validateTemplate({ ...baseTemplate, protocol: "vless" })
    ).toMatchObject({ ok: true });
    expect(
      validateTemplate({ ...baseTemplate, protocol: "vmess" })
    ).toMatchObject({ ok: true });
  });

  it("accepts trojan templates with a password credential", () => {
    expect(
      validateTemplate({
        ...baseTemplate,
        protocol: "trojan",
        uuid: "",
        password: "secret-password"
      })
    ).toMatchObject({ ok: true });
  });

  it("rejects templates missing the credential required by their protocol", () => {
    expect(
      validateTemplate({ ...baseTemplate, protocol: "vless", uuid: "" })
    ).toMatchObject({ ok: false });
    expect(
      validateTemplate({ ...baseTemplate, protocol: "trojan", password: "" })
    ).toMatchObject({ ok: false });
  });
});
