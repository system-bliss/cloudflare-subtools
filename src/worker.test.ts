import { describe, expect, it } from "vitest";
import worker from "./index";
import { CONFIG_KEY } from "./storage";
import type { AppConfig } from "./types";

class MemoryKV {
  private values = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    return this.values.get(key) ?? null;
  }

  async put(key: string, value: string): Promise<void> {
    this.values.set(key, value);
  }
}

function makeEnv(config?: AppConfig): Env {
  const kv = new MemoryKV();
  if (config) {
    void kv.put(CONFIG_KEY, JSON.stringify(config));
  }

  return {
    SUBTOOLS_KV: kv as unknown as KVNamespace,
    ADMIN_PASSWORD: "admin-password",
    API_TOKEN: "api-token",
    SESSION_SECRET: "session-secret"
  };
}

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

describe("worker routes", () => {
  it("redirects unauthenticated admin requests to the login page", async () => {
    const response = await worker.fetch(
      new Request("https://example.com/admin"),
      makeEnv()
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login");
  });

  it("serves public subscriptions only when the group token matches", async () => {
    const env = makeEnv(config);
    const ok = await worker.fetch(
      new Request("https://example.com/sub/group-1/sub-token?format=clash"),
      env
    );
    const denied = await worker.fetch(
      new Request("https://example.com/sub/group-1/wrong-token?format=clash"),
      env
    );

    expect(ok.status).toBe(200);
    expect(await ok.text()).toContain("proxies:");
    expect(denied.status).toBe(404);
  });

  it("updates IP group content through the bearer-token API", async () => {
    const env = makeEnv(config);
    const response = await worker.fetch(
      new Request("https://example.com/api/groups/group-1/ips", {
        method: "PUT",
        headers: {
          authorization: "Bearer api-token",
          "content-type": "application/json"
        },
        body: JSON.stringify({ ips: ["1.0.0.1", "[2606:4700:4700::1001]:2053"] })
      }),
      env
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      groupId: "group-1",
      count: 2
    });
  });

  it("returns the full app config through the bearer-token API", async () => {
    const env = makeEnv(config);
    const response = await worker.fetch(
      new Request("https://example.com/api/config", {
        headers: {
          authorization: "Bearer api-token"
        }
      }),
      env
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(config);
  });

  it("protects the config API with the bearer token", async () => {
    const env = makeEnv(config);
    const missing = await worker.fetch(new Request("https://example.com/api/config"), env);
    const wrong = await worker.fetch(
      new Request("https://example.com/api/config", {
        headers: {
          authorization: "Bearer wrong-token"
        }
      }),
      env
    );

    expect(missing.status).toBe(401);
    await expect(missing.json()).resolves.toEqual({ error: "Unauthorized" });
    expect(wrong.status).toBe(401);
    await expect(wrong.json()).resolves.toEqual({ error: "Unauthorized" });
  });
});
