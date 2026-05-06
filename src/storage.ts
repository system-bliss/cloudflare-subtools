import type { AppConfig } from "./types";

export const CONFIG_KEY = "config:v1";

export function emptyConfig(now = new Date().toISOString()): AppConfig {
  return {
    templates: [],
    groups: [],
    updatedAt: now
  };
}

export async function loadConfig(kv: KVNamespace): Promise<AppConfig> {
  const stored = await kv.get(CONFIG_KEY);
  if (!stored) {
    return emptyConfig();
  }

  return JSON.parse(stored) as AppConfig;
}

export async function saveConfig(kv: KVNamespace, config: AppConfig): Promise<void> {
  await kv.put(CONFIG_KEY, JSON.stringify(config));
}
