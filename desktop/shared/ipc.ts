import type { AppConfig, DesktopSettings, UploadResponse } from "./types.js";

export interface CommandPreview {
  executablePath: string;
  args: string[];
  resultPath: string;
  family: "IPv4" | "IPv6";
}

export interface RunEvent {
  type: "log" | "error" | "done";
  message: string;
}

export interface RunResult {
  exitCode: number;
  resultPath: string;
  topIps: string[];
}

export interface CfstGuiApi {
  loadSettings(): Promise<DesktopSettings>;
  saveSettings(settings: DesktopSettings): Promise<DesktopSettings>;
  saveToken(token: string, masterPassword: string): Promise<DesktopSettings>;
  unlockToken(masterPassword: string): Promise<boolean>;
  fetchConfig(baseUrl: string, apiToken?: string): Promise<AppConfig>;
  uploadIps(baseUrl: string, groupId: string, ipText: string, apiToken?: string): Promise<UploadResponse>;
  chooseDirectory(): Promise<string | undefined>;
  chooseFile(): Promise<string | undefined>;
  previewCommand(settings: DesktopSettings): Promise<CommandPreview>;
  runCfst(settings: DesktopSettings): Promise<RunResult>;
  stopCfst(): Promise<boolean>;
  onRunEvent(callback: (event: RunEvent) => void): () => void;
}
