import { describe, expect, it, vi } from "vitest";
import { applyTerminalOutput, getErrorMessage, saveTokenWithCurrentSettings } from "./actions";
import type { CfstGuiApi } from "../shared/ipc";
import type { DesktopSettings, EncryptedSecret } from "../shared/types";

const settings: DesktopSettings = {
  baseUrl: "https://cfst.example.com",
  selectedGroupId: "group-1",
  cfst: {
    toolDir: "D:\\tools\\cfst",
    executablePath: "D:\\tools\\cfst\\CloudflareST.exe",
    outputDir: "D:\\tools\\cfst\\out",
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

const encryptedToken: EncryptedSecret = {
  version: 1,
  algorithm: "aes-256-gcm",
  kdf: "pbkdf2-sha256",
  iterations: 100000,
  salt: "salt",
  iv: "iv",
  ciphertext: "ciphertext",
  authTag: "authTag"
};

describe("desktop renderer actions", () => {
  it("overwrites the active terminal line when CFST emits carriage-return progress", () => {
    let logs = applyTerminalOutput([], "Starting CFST (IPv4)...\n");
    logs = applyTerminalOutput(logs, "0 / 5955 [____] 可用: 0");
    logs = applyTerminalOutput(logs, "\r1 / 5955 [____] 可用: 1");
    logs = applyTerminalOutput(logs, "\r29 / 5955 [____] 可用: 4");

    expect(logs.join("")).toBe("Starting CFST (IPv4)...\n29 / 5955 [____] 可用: 4");
  });

  it("keeps CRLF output as normal new lines", () => {
    const logs = applyTerminalOutput([], "first\r\nsecond\r\n");

    expect(logs.join("")).toBe("first\nsecond\n");
  });

  it("collapses repeated CFST progress fragments even when carriage returns are missing", () => {
    const logs = applyTerminalOutput(
      ["开始延迟测速（模式：HTTP, 端口：443, 范围：0 ~ 150 ms, 丢包：1.00)\n"],
      [
        "0 / 5955 [____] 可用:   ",
        "0 / 5955 [____] 可用: 0  ",
        "2 / 5955 [____] 可用: 2  ",
        "33 / 5955 [____"
      ].join("")
    );

    expect(logs.join("")).toBe(
      "开始延迟测速（模式：HTTP, 端口：443, 范围：0 ~ 150 ms, 丢包：1.00)\n33 / 5955 [____"
    );
  });

  it("persists the current renderer settings before saving the API token", async () => {
    const calls: string[] = [];
    let mainProcessSettings: DesktopSettings = { ...settings, baseUrl: "" };
    const api = {
      saveSettings: vi.fn(async (value: DesktopSettings) => {
        calls.push(`settings:${value.baseUrl}`);
        mainProcessSettings = value;
        return mainProcessSettings;
      }),
      saveToken: vi.fn(async () => {
        calls.push("token");
        return { ...mainProcessSettings, encryptedToken };
      })
    } satisfies Pick<CfstGuiApi, "saveSettings" | "saveToken">;

    await expect(saveTokenWithCurrentSettings(api, settings, "api-token", "master-password")).resolves.toMatchObject({
      baseUrl: "https://cfst.example.com",
      selectedGroupId: "group-1",
      encryptedToken
    });

    expect(api.saveSettings).toHaveBeenCalledWith(settings);
    expect(api.saveToken).toHaveBeenCalledWith("api-token", "master-password");
    expect(calls).toEqual(["settings:https://cfst.example.com", "token"]);
  });

  it("returns useful messages for failed button actions", () => {
    expect(getErrorMessage(new Error("Base URL is required"), "Unable to load remote config")).toBe(
      "Base URL is required"
    );
    expect(getErrorMessage("nope", "Unable to load remote config")).toBe("Unable to load remote config");
  });
});
