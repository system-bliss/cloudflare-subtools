import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { defaultSettings, loadSettings, saveSettings } from "./configStore";

describe("desktop config store", () => {
  it("returns defaults when the settings file does not exist", () => {
    const dir = mkdtempSync(join(tmpdir(), "cfst-settings-"));

    try {
      expect(loadSettings(dir)).toEqual(defaultSettings());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("persists non-secret settings and encrypted token metadata", () => {
    const dir = mkdtempSync(join(tmpdir(), "cfst-settings-"));
    const settings = {
      ...defaultSettings(),
      baseUrl: "https://example.com",
      selectedGroupId: "group-1",
      cfst: {
        ...defaultSettings().cfst,
        toolDir: "/tools/cfst",
        top: 20
      },
      encryptedToken: {
        version: 1 as const,
        algorithm: "aes-256-gcm" as const,
        kdf: "pbkdf2-sha256" as const,
        iterations: 210000,
        salt: "salt",
        iv: "iv",
        ciphertext: "cipher",
        authTag: "tag"
      }
    };

    try {
      saveSettings(dir, settings);
      expect(loadSettings(dir)).toEqual(settings);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
