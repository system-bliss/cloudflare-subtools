import { useEffect, useMemo, useState } from "react";
import {
  FileSearch,
  FolderOpen,
  KeyRound,
  Play,
  RefreshCw,
  Save,
  Square,
  UploadCloud
} from "lucide-react";
import type { ReactElement } from "react";
import type { AppConfig, CfstSettings, DesktopSettings, IpGroup } from "../shared/types";
import type { CommandPreview, RunEvent } from "../shared/ipc";
import { applyTerminalOutput, getErrorMessage, saveTokenWithCurrentSettings } from "./actions";

const initialSettings: DesktopSettings = {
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

function selectedGroup(config: AppConfig | undefined, groupId: string): IpGroup | undefined {
  return config?.groups.find((group) => group.id === groupId);
}

function numberValue(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function compactCommand(preview: CommandPreview | undefined): string {
  if (!preview) {
    return "";
  }
  return [preview.executablePath, ...preview.args].map((part) => (part.includes(" ") ? `"${part}"` : part)).join(" ");
}

export function App(): ReactElement {
  const [settings, setSettings] = useState<DesktopSettings>(initialSettings);
  const [config, setConfig] = useState<AppConfig>();
  const [tokenInput, setTokenInput] = useState("");
  const [masterPassword, setMasterPassword] = useState("");
  const [tokenUnlocked, setTokenUnlocked] = useState(false);
  const [preview, setPreview] = useState<CommandPreview>();
  const [logs, setLogs] = useState<string[]>([]);
  const [topIps, setTopIps] = useState<string[]>([]);
  const [resultPath, setResultPath] = useState("");
  const [status, setStatus] = useState("Ready");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);

  const group = useMemo(() => selectedGroup(config, settings.selectedGroupId), [config, settings.selectedGroupId]);

  useEffect(() => {
    void window.cfstGui.loadSettings().then((loaded) => {
      setSettings(loaded);
      setTokenUnlocked(false);
    });

    return window.cfstGui.onRunEvent((event: RunEvent) => {
      setLogs((current) => applyTerminalOutput(current, event.message));
      if (event.type === "error") {
        setError(event.message);
      }
      if (event.type === "done") {
        setStatus(event.message);
      }
    });
  }, []);

  useEffect(() => {
    void window.cfstGui.previewCommand(settings).then(setPreview).catch(() => setPreview(undefined));
  }, [settings]);

  function updateSettings(patch: Partial<DesktopSettings>): void {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function updateCfst(patch: Partial<CfstSettings>): void {
    setSettings((current) => ({ ...current, cfst: { ...current.cfst, ...patch } }));
  }

  async function persist(): Promise<void> {
    setError("");
    try {
      const saved = await window.cfstGui.saveSettings(settings);
      setSettings(saved);
      setStatus("Settings saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save settings"));
    }
  }

  async function saveToken(): Promise<void> {
    setError("");
    try {
      const saved = await saveTokenWithCurrentSettings(window.cfstGui, settings, tokenInput, masterPassword);
      setSettings(saved);
      setTokenInput("");
      setTokenUnlocked(true);
      setStatus("API token saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save API token"));
    }
  }

  async function unlockToken(): Promise<void> {
    setError("");
    try {
      const unlocked = await window.cfstGui.unlockToken(masterPassword);
      setTokenUnlocked(unlocked);
      setStatus(unlocked ? "API token unlocked." : "No saved API token.");
    } catch (unlockError) {
      setError(getErrorMessage(unlockError, "Unable to unlock API token"));
    }
  }

  async function fetchConfig(): Promise<void> {
    setError("");
    setStatus("Loading remote config...");
    try {
      const remoteConfig = await window.cfstGui.fetchConfig(settings.baseUrl, tokenInput || undefined);
      setConfig(remoteConfig);
      if (!settings.selectedGroupId && remoteConfig.groups[0]) {
        updateSettings({ selectedGroupId: remoteConfig.groups[0].id });
      }
      setStatus("Remote config loaded.");
    } catch (fetchError) {
      setStatus("Remote config load failed.");
      setError(getErrorMessage(fetchError, "Unable to load remote config"));
    }
  }

  async function chooseToolDir(): Promise<void> {
    const path = await window.cfstGui.chooseDirectory();
    if (path) {
      updateCfst({ toolDir: path });
    }
  }

  async function chooseExecutable(): Promise<void> {
    const path = await window.cfstGui.chooseFile();
    if (path) {
      updateCfst({ executablePath: path });
    }
  }

  async function chooseOutputDir(): Promise<void> {
    const path = await window.cfstGui.chooseDirectory();
    if (path) {
      updateCfst({ outputDir: path });
    }
  }

  async function runCfst(): Promise<void> {
    setRunning(true);
    setError("");
    setLogs([]);
    setTopIps([]);
    setResultPath("");
    try {
      await window.cfstGui.saveSettings(settings);
      const result = await window.cfstGui.runCfst(settings);
      setTopIps(result.topIps);
      setResultPath(result.resultPath);
      setStatus(`TOP${result.topIps.length} parsed.`);
      if (settings.cfst.autoUpload) {
        await uploadIps(result.topIps);
      }
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "CFST run failed");
    } finally {
      setRunning(false);
    }
  }

  async function stopCfst(): Promise<void> {
    await window.cfstGui.stopCfst();
    setRunning(false);
  }

  async function uploadIps(ips = topIps): Promise<void> {
    if (!settings.selectedGroupId) {
      throw new Error("Select an IP group before uploading");
    }
    const response = await window.cfstGui.uploadIps(
      settings.baseUrl,
      settings.selectedGroupId,
      ips.join("\n"),
      tokenInput || undefined
    );
    setStatus(`Uploaded ${response.count} IPs.`);
    await fetchConfig();
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <h1>CFST GUI</h1>
          <span>{status}</span>
        </div>
        <div className="top-actions">
          <button type="button" title="保存设置" onClick={() => void persist()}>
            <Save size={17} />
            保存
          </button>
          <button type="button" title="拉取服务端配置" onClick={() => void fetchConfig()}>
            <RefreshCw size={17} />
            拉取配置
          </button>
        </div>
      </header>

      {error ? <div className="error-line">{error}</div> : null}

      <section className="workspace">
        <section className="panel connection-panel">
          <div className="panel-head">
            <h2>连接配置</h2>
            <span className={tokenUnlocked ? "badge ok" : "badge"}>{tokenUnlocked ? "已解锁" : "未解锁"}</span>
          </div>
          <label>
            回连域名
            <input
              value={settings.baseUrl}
              placeholder="https://ck-tools.example.com"
              onChange={(event) => updateSettings({ baseUrl: event.target.value })}
            />
          </label>
          <div className="split">
            <label>
              API Token
              <input
                type="password"
                value={tokenInput}
                onChange={(event) => setTokenInput(event.target.value)}
                autoComplete="off"
              />
            </label>
            <label>
              主密码
              <input
                type="password"
                value={masterPassword}
                onChange={(event) => setMasterPassword(event.target.value)}
                autoComplete="current-password"
              />
            </label>
          </div>
          <div className="button-row">
            <button type="button" title="保存加密 Token" onClick={() => void saveToken()}>
              <KeyRound size={17} />
              保存 Token
            </button>
            <button type="button" title="解锁 Token" className="secondary" onClick={() => void unlockToken()}>
              <KeyRound size={17} />
              解锁
            </button>
          </div>

          <div className="group-list">
            <div className="panel-head compact">
              <h2>IP 分组</h2>
              <span className="badge">{config?.groups.length ?? 0}</span>
            </div>
            {config?.groups.map((item) => (
              <button
                className={`group-item ${item.id === settings.selectedGroupId ? "active" : ""}`}
                key={item.id}
                type="button"
                onClick={() => updateSettings({ selectedGroupId: item.id })}
              >
                <strong>{item.name}</strong>
                <span>{item.ips.length} IP</span>
                <code>{item.id}</code>
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>CFST 运行配置</h2>
            <span className="badge">{preview?.family ?? settings.cfst.addressFamily}</span>
          </div>

          <label>
            工具目录
            <div className="path-row">
              <input value={settings.cfst.toolDir} onChange={(event) => updateCfst({ toolDir: event.target.value })} />
              <button type="button" title="选择工具目录" className="icon-button" onClick={() => void chooseToolDir()}>
                <FolderOpen size={18} />
              </button>
            </div>
          </label>
          <label>
            CFST 可执行文件
            <div className="path-row">
              <input
                value={settings.cfst.executablePath}
                onChange={(event) => updateCfst({ executablePath: event.target.value })}
              />
              <button type="button" title="选择可执行文件" className="icon-button" onClick={() => void chooseExecutable()}>
                <FileSearch size={18} />
              </button>
            </div>
          </label>
          <label>
            输出目录
            <div className="path-row">
              <input
                value={settings.cfst.outputDir}
                onChange={(event) => updateCfst({ outputDir: event.target.value })}
              />
              <button type="button" title="选择输出目录" className="icon-button" onClick={() => void chooseOutputDir()}>
                <FolderOpen size={18} />
              </button>
            </div>
          </label>

          <div className="settings-grid">
            <label>
              地址族
              <select
                value={settings.cfst.addressFamily}
                onChange={(event) => updateCfst({ addressFamily: event.target.value as CfstSettings["addressFamily"] })}
              >
                <option value="Auto">Auto</option>
                <option value="IPv4">IPv4</option>
                <option value="IPv6">IPv6</option>
              </select>
            </label>
            <label>
              TOP
              <input
                type="number"
                min={1}
                value={settings.cfst.top}
                onChange={(event) => updateCfst({ top: numberValue(event.target.value, 10) })}
              />
            </label>
            <label>
              端口
              <input
                type="number"
                min={1}
                max={65535}
                value={settings.cfst.port}
                onChange={(event) => updateCfst({ port: numberValue(event.target.value, 443) })}
              />
            </label>
            <label>
              线程
              <input
                type="number"
                min={1}
                max={1000}
                value={settings.cfst.threadCount}
                onChange={(event) => updateCfst({ threadCount: numberValue(event.target.value, 100) })}
              />
            </label>
            <label>
              延迟上限
              <input
                type="number"
                min={1}
                value={settings.cfst.latencyLimit}
                onChange={(event) => updateCfst({ latencyLimit: numberValue(event.target.value, 150) })}
              />
            </label>
          </div>

          <div className="toggle-row">
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.cfst.httping}
                onChange={(event) => updateCfst({ httping: event.target.checked })}
              />
              HTTPing
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.cfst.autoUpload}
                onChange={(event) => updateCfst({ autoUpload: event.target.checked })}
              />
              自动上传
            </label>
          </div>

          <label>
            高级参数
            <input
              value={settings.cfst.extraArgs}
              placeholder='-url "https://speed.example.com/100MB.test"'
              onChange={(event) => updateCfst({ extraArgs: event.target.value })}
            />
          </label>
          <label>
            命令预览
            <textarea readOnly value={compactCommand(preview)} />
          </label>
        </section>
      </section>

      <section className="runtime-band">
        <div className="panel">
          <div className="panel-head">
            <h2>运行</h2>
            <div className="button-row">
              <button type="button" title="启动 CFST" disabled={running} onClick={() => void runCfst()}>
                <Play size={17} />
                启动
              </button>
              <button type="button" title="停止 CFST" className="secondary" disabled={!running} onClick={() => void stopCfst()}>
                <Square size={17} />
                停止
              </button>
              <button type="button" title="上传结果" disabled={topIps.length === 0} onClick={() => void uploadIps()}>
                <UploadCloud size={17} />
                上传
              </button>
            </div>
          </div>
          <div className="runtime-grid">
            <div>
              <h3>TOP 结果</h3>
              <div className="result-meta">{resultPath || "result.csv"}</div>
              <ol className="ip-list">
                {topIps.map((ip) => (
                  <li key={ip}>
                    <code>{ip}</code>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h3>当前分组</h3>
              <div className="result-meta">{group ? `${group.name} / ${group.id}` : "未选择"}</div>
              <textarea className="current-ips" readOnly value={group?.ipText ?? ""} />
            </div>
            <div>
              <h3>日志</h3>
              <pre className="log-view">{logs.join("")}</pre>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
