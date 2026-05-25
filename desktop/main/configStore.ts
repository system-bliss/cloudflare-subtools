import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { DesktopSettings } from "../shared/types.js";

const SETTINGS_FILE = "settings.json";

export function defaultSettings(): DesktopSettings {
  return {
    baseUrl: "",
    selectedGroupId: "",
    cfst: {
      toolDir: "",
      executablePath: "",
      outputDir: "",
      addressFamily: "Auto",
      top: 10,
      port: 443,
      threadCount: 100,
      latencyLimit: 150,
      httping: true,
      extraArgs: "",
      autoUpload: false
    }
  };
}

function settingsPath(userDataDir: string): string {
  return join(userDataDir, SETTINGS_FILE);
}

export function loadSettings(userDataDir: string): DesktopSettings {
  const path = settingsPath(userDataDir);
  if (!existsSync(path)) {
    return defaultSettings();
  }

  const parsed = JSON.parse(readFileSync(path, "utf8")) as Partial<DesktopSettings>;
  const defaults = defaultSettings();
  return {
    ...defaults,
    ...parsed,
    cfst: {
      ...defaults.cfst,
      ...parsed.cfst
    }
  };
}

export function saveSettings(userDataDir: string, settings: DesktopSettings): void {
  mkdirSync(userDataDir, { recursive: true });
  writeFileSync(settingsPath(userDataDir), JSON.stringify(settings, null, 2), "utf8");
}
