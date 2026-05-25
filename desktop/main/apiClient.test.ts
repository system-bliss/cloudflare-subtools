import { describe, expect, it } from "vitest";
import { fetchRemoteConfig, uploadGroupIps, type FetchLike } from "./apiClient";
import type { AppConfig } from "../shared/types";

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
      ips: [{ host: "1.1.1.1", raw: "1.1.1.1" }],
      templateIds: ["tpl-1"],
      subscriptionToken: "sub-token",
      updatedAt: "2026-05-06T00:00:00.000Z"
    }
  ],
  updatedAt: "2026-05-06T00:00:00.000Z"
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" }
  });
}

describe("desktop API client", () => {
  it("fetches full remote config with bearer auth", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetcher: FetchLike = async (url, init) => {
      calls.push({ url: String(url), init });
      return jsonResponse(config);
    };

    await expect(fetchRemoteConfig("https://example.com/", "token-1", fetcher)).resolves.toEqual(config);

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://example.com/api/config");
    expect(calls[0].init?.headers).toMatchObject({
      authorization: "Bearer token-1"
    });
  });

  it("uses the Worker origin when an admin page URL is entered as the base URL", async () => {
    const calls: string[] = [];
    const fetcher: FetchLike = async (url) => {
      calls.push(String(url));
      return jsonResponse(config);
    };

    await fetchRemoteConfig("https://example.com/admin", "token-1", fetcher);

    expect(calls).toEqual(["https://example.com/api/config"]);
  });

  it("uploads selected group IPs as text/plain", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetcher: FetchLike = async (url, init) => {
      calls.push({ url: String(url), init });
      return jsonResponse({ ok: true, groupId: "group/1", count: 2, updatedAt: "now" });
    };

    await expect(
      uploadGroupIps("https://example.com", "token-1", "group/1", "1.1.1.1\n1.0.0.1", fetcher)
    ).resolves.toMatchObject({ ok: true, count: 2 });

    expect(calls[0].url).toBe("https://example.com/api/groups/group%2F1/ips");
    expect(calls[0].init).toMatchObject({
      method: "PUT",
      body: "1.1.1.1\n1.0.0.1"
    });
    expect(calls[0].init?.headers).toMatchObject({
      authorization: "Bearer token-1",
      "content-type": "text/plain; charset=utf-8"
    });
  });

  it("reports API errors with HTTP status and response text", async () => {
    const fetcher: FetchLike = async () => jsonResponse({ error: "Unauthorized" }, 401);

    await expect(fetchRemoteConfig("https://example.com", "bad-token", fetcher)).rejects.toThrow(
      "API request failed with status 401"
    );
  });
});
