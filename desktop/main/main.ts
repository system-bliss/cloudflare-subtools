import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { fetchRemoteConfig, uploadGroupIps } from "./apiClient.js";
import {
  buildCfstArguments,
  detectIPv6Internet,
  parseCfstResultTopIps,
  resolveCfstPaths,
  runCfstProcess
} from "./cfst.js";
import { defaultSettings, loadSettings, saveSettings } from "./configStore.js";
import { decryptSecret, encryptSecret } from "./cryptoVault.js";
import type { DesktopSettings } from "../shared/types.js";
import type { CommandPreview, RunEvent, RunResult } from "../shared/ipc.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let mainWindow: BrowserWindow | undefined;
let currentSettings: DesktopSettings = defaultSettings();
let unlockedApiToken = "";
let runningCfst: ChildProcessWithoutNullStreams | undefined;

function userDataDir(): string {
  return app.getPath("userData");
}

function sendRunEvent(event: RunEvent): void {
  mainWindow?.webContents.send("cfst:event", event);
}

function getApiToken(explicitToken?: string): string {
  const token = explicitToken?.trim() || unlockedApiToken;
  if (!token) {
    throw new Error("API token is locked or empty");
  }
  return token;
}

function persist(settings: DesktopSettings): DesktopSettings {
  currentSettings = settings;
  saveSettings(userDataDir(), currentSettings);
  return currentSettings;
}

function createWindow(): void {
  const preloadPath = join(__dirname, "..", "preload.js");
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 960,
    minHeight: 680,
    backgroundColor: "#f5f7fb",
    title: "CFST GUI",
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    void mainWindow.loadURL(devServerUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, "..", "..", "desktop-renderer", "index.html"));
  }
}

function registerIpc(): void {
  ipcMain.handle("settings:load", async () => currentSettings);

  ipcMain.handle("settings:save", async (_event, settings: DesktopSettings) => persist(settings));

  ipcMain.handle("token:save", async (_event, token: string, masterPassword: string) => {
    unlockedApiToken = token;
    return persist({
      ...currentSettings,
      encryptedToken: await encryptSecret(token, masterPassword)
    });
  });

  ipcMain.handle("token:unlock", async (_event, masterPassword: string) => {
    if (!currentSettings.encryptedToken) {
      return false;
    }
    unlockedApiToken = await decryptSecret(currentSettings.encryptedToken, masterPassword);
    return true;
  });

  ipcMain.handle("api:fetch-config", async (_event, baseUrl: string, apiToken?: string) =>
    fetchRemoteConfig(baseUrl, getApiToken(apiToken))
  );

  ipcMain.handle("api:upload-ips", async (_event, baseUrl: string, groupId: string, ipText: string, apiToken?: string) =>
    uploadGroupIps(baseUrl, getApiToken(apiToken), groupId, ipText)
  );

  ipcMain.handle("dialog:directory", async () => {
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, { properties: ["openDirectory"] })
      : await dialog.showOpenDialog({ properties: ["openDirectory"] });
    return result.canceled ? undefined : result.filePaths[0];
  });

  ipcMain.handle("dialog:file", async () => {
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, { properties: ["openFile"] })
      : await dialog.showOpenDialog({ properties: ["openFile"] });
    return result.canceled ? undefined : result.filePaths[0];
  });

  ipcMain.handle("cfst:preview-command", async (_event, settings: DesktopSettings): Promise<CommandPreview> => {
    const ipv6Available = settings.cfst.addressFamily === "Auto" ? await detectIPv6Internet() : false;
    const paths = resolveCfstPaths(settings.cfst, process.platform, ipv6Available);
    return {
      executablePath: paths.executablePath,
      args: buildCfstArguments(paths, settings.cfst),
      resultPath: paths.resultPath,
      family: paths.family
    };
  });

  ipcMain.handle("cfst:stop", async () => {
    if (!runningCfst) {
      return false;
    }
    runningCfst.kill();
    runningCfst = undefined;
    sendRunEvent({ type: "done", message: "CFST process stopped." });
    return true;
  });

  ipcMain.handle("cfst:run", async (_event, settings: DesktopSettings): Promise<RunResult> => {
    if (runningCfst) {
      throw new Error("CFST is already running");
    }

    const ipv6Available = settings.cfst.addressFamily === "Auto" ? await detectIPv6Internet() : false;
    const paths = resolveCfstPaths(settings.cfst, process.platform, ipv6Available);
    mkdirSync(paths.outputDir, { recursive: true });
    sendRunEvent({ type: "log", message: `Starting CFST (${paths.family})...\n` });

    return new Promise((resolve, reject) => {
      try {
        const child = runCfstProcess(paths, settings.cfst, (message: string) => {
          sendRunEvent({ type: "log", message });
        });
        runningCfst = child;

        child.on("error", (error) => {
          runningCfst = undefined;
          sendRunEvent({ type: "error", message: error.message });
          reject(error);
        });

        child.on("close", (exitCode) => {
          runningCfst = undefined;
          const code = exitCode ?? -1;
          if (code !== 0) {
            const error = new Error(`CFST exited with code ${code}`);
            sendRunEvent({ type: "error", message: error.message });
            reject(error);
            return;
          }

          try {
            const topIps = parseCfstResultTopIps(paths.resultPath, settings.cfst.top);
            sendRunEvent({ type: "done", message: `\nCFST completed. Parsed TOP${topIps.length}.` });
            resolve({ exitCode: code, resultPath: paths.resultPath, topIps });
          } catch (error) {
            sendRunEvent({ type: "error", message: error instanceof Error ? error.message : "Unable to parse CFST result" });
            reject(error);
          }
        });
      } catch (error) {
        runningCfst = undefined;
        reject(error);
        return;
      }
    });
  });
}

void app.whenReady().then(() => {
  currentSettings = loadSettings(userDataDir());
  registerIpc();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
