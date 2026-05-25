import { contextBridge, ipcRenderer } from "electron";
import type { CfstGuiApi, RunEvent } from "./shared/ipc.js";
import type { DesktopSettings } from "./shared/types.js";

const api: CfstGuiApi = {
  loadSettings: () => ipcRenderer.invoke("settings:load") as Promise<DesktopSettings>,
  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings) as Promise<DesktopSettings>,
  saveToken: (token, masterPassword) =>
    ipcRenderer.invoke("token:save", token, masterPassword) as Promise<DesktopSettings>,
  unlockToken: (masterPassword) => ipcRenderer.invoke("token:unlock", masterPassword) as Promise<boolean>,
  fetchConfig: (baseUrl, apiToken) => ipcRenderer.invoke("api:fetch-config", baseUrl, apiToken),
  uploadIps: (baseUrl, groupId, ipText, apiToken) =>
    ipcRenderer.invoke("api:upload-ips", baseUrl, groupId, ipText, apiToken),
  chooseDirectory: () => ipcRenderer.invoke("dialog:directory") as Promise<string | undefined>,
  chooseFile: () => ipcRenderer.invoke("dialog:file") as Promise<string | undefined>,
  previewCommand: (settings) => ipcRenderer.invoke("cfst:preview-command", settings),
  runCfst: (settings) => ipcRenderer.invoke("cfst:run", settings),
  stopCfst: () => ipcRenderer.invoke("cfst:stop") as Promise<boolean>,
  onRunEvent: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, value: RunEvent) => callback(value);
    ipcRenderer.on("cfst:event", listener);
    return () => ipcRenderer.removeListener("cfst:event", listener);
  }
};

contextBridge.exposeInMainWorld("cfstGui", api);
