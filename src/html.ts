import type { AppConfig, IpGroup, NodeTemplate, Protocol } from "./types";

const T = {
  loginTitle: "SubTools \u767b\u5f55",
  loginHint: "\u8f93\u5165\u7ba1\u7406\u5458\u5bc6\u7801\u7ee7\u7eed\u3002",
  password: "\u5bc6\u7801",
  login: "\u767b\u5f55",
  adminTitle: "SubTools \u7ba1\u7406",
  templates: "\u8282\u70b9\u6a21\u677f",
  groups: "IP \u5206\u7ec4",
  apiUpdate: "API \u66f4\u65b0",
  logout: "\u9000\u51fa",
  newTemplate: "\u65b0\u589e\u8282\u70b9\u6a21\u677f",
  saveTemplate: "\u4fdd\u5b58\u6a21\u677f",
  createTemplate: "\u521b\u5efa\u6a21\u677f",
  delete: "\u5220\u9664",
  remark: "\u5907\u6ce8",
  protocol: "\u534f\u8bae",
  port: "\u7aef\u53e3",
  newGroup: "\u65b0\u589e IP \u5206\u7ec4",
  saveGroup: "\u4fdd\u5b58\u5206\u7ec4",
  createGroup: "\u521b\u5efa\u5206\u7ec4",
  refreshToken: "\u5237\u65b0\u8ba2\u9605 Token",
  groupName: "\u5206\u7ec4\u540d\u79f0",
  ipText: "IP \u5185\u5bb9",
  selectTemplates: "\u9009\u7528\u8282\u70b9\u6a21\u677f",
  selectAll: "\u5168\u9009",
  clear: "\u6e05\u7a7a",
  noTemplates: "\u8bf7\u5148\u521b\u5efa\u6a21\u677f\u3002",
  noGroups: "\u6682\u65e0\u5df2\u4fdd\u5b58\u7684 IP \u5206\u7ec4\u3002",
  links: "\u8ba2\u9605\u94fe\u63a5",
  apiToken: "\u4f7f\u7528",
  templateCount: "\u6a21\u677f",
  groupCount: "\u5206\u7ec4",
  endpointCount: "\u5730\u5740",
  lastUpdated: "\u6700\u540e\u66f4\u65b0",
  updatedAt: "\u66f4\u65b0\u4e8e",
  savedTemplates: "\u5df2\u4fdd\u5b58\u7684\u8282\u70b9\u6a21\u677f",
  savedGroups: "\u5df2\u4fdd\u5b58\u7684 IP \u5206\u7ec4",
  itemUnit: "\u9879",
  wrongPassword: "\u5bc6\u7801\u9519\u8bef",
  echConfig: "ECH \u57df\u540d\u6216 Base64 \u914d\u7f6e",
  active: "\u8fd0\u884c\u4e2d",
  security: "\u5b89\u5168",
  collapse: "\u6536\u8d77",
  expand: "\u5c55\u5f00",
  emptyTime: "-"
} as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function selected(value: string, expected: string): string {
  return value === expected ? " selected" : "";
}

function checked(value: boolean): string {
  return value ? " checked" : "";
}

function protocolLabel(template: NodeTemplate): string {
  return template.protocol.toUpperCase();
}

function countEndpoints(config: AppConfig): number {
  return config.groups.reduce((total, group) => total + group.ips.length, 0);
}

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f4f6f8;
      --panel: #ffffff;
      --panel-soft: #f9fafb;
      --text: #172033;
      --muted: #647084;
      --line: #dce3ec;
      --accent: #1769e0;
      --accent-soft: #e8f1ff;
      --green: #16845b;
      --green-soft: #e7f6ef;
      --red: #c83532;
      --red-soft: #fff0ef;
      --shadow: 0 12px 32px rgba(23, 32, 51, 0.08);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--text);
    }
    h1, h2, h3, p { margin: 0; }
    h1 { font-size: 22px; line-height: 1.2; }
    h2 { font-size: 18px; line-height: 1.25; }
    h3 { font-size: 15px; line-height: 1.25; }
    p { color: var(--muted); }
    a { color: var(--accent); }
    .app-header {
      position: sticky;
      top: 0;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding: 14px 24px;
      background: rgba(255, 255, 255, 0.94);
      border-bottom: 1px solid var(--line);
      backdrop-filter: blur(10px);
    }
    .brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .brand-mark {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 8px;
      background: var(--text);
      color: #fff;
      font-weight: 800;
      letter-spacing: 0;
    }
    .brand-copy { display: grid; gap: 3px; min-width: 0; }
    .brand-copy span, .meta { color: var(--muted); font-size: 13px; }
    .layout {
      width: min(1240px, calc(100% - 32px));
      margin: 22px auto 56px;
      display: grid;
      gap: 18px;
    }
    .metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .metric {
      display: grid;
      gap: 6px;
      padding: 14px;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      box-shadow: var(--shadow);
    }
    .metric strong { font-size: 22px; line-height: 1; }
    .metric span { color: var(--muted); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0; }
    .workspace { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
    .section {
      display: grid;
      gap: 14px;
      padding: 18px;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      box-shadow: var(--shadow);
    }
    .section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .section-title { display: grid; gap: 4px; }
    .section-title span { color: var(--muted); font-size: 13px; }
    .grid { display: grid; gap: 12px; }
    .two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .stack { display: grid; gap: 12px; }
    .row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .panel {
      display: grid;
      gap: 14px;
      padding: 14px;
      background: var(--panel-soft);
      border: 1px solid var(--line);
      border-radius: 8px;
    }
    .panel.create { background: #fff; }
    .panel.collapsible { overflow: hidden; }
    .panel.collapsed { gap: 0; background: #fff; }
    .panel.collapsed > :not(.panel-head) { display: none; }
    .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .panel-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }
    .pill {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: #124f9f;
      font-size: 12px;
      font-weight: 800;
    }
    .pill.green { background: var(--green-soft); color: var(--green); }
    label { display: grid; gap: 6px; color: #2c3749; font-size: 13px; font-weight: 700; }
    input, select, textarea {
      width: 100%;
      min-height: 40px;
      border: 1px solid var(--line);
      border-radius: 6px;
      padding: 8px 10px;
      background: #fff;
      color: var(--text);
      font: inherit;
      outline: none;
    }
    input:focus, select:focus, textarea:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(23, 105, 224, 0.12);
    }
    textarea {
      min-height: 132px;
      resize: vertical;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 13px;
      line-height: 1.55;
    }
    input[type="checkbox"] { width: 16px; min-height: 16px; accent-color: var(--accent); }
    .check {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 32px;
      padding: 5px 8px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: #fff;
      font-weight: 700;
    }
    .template-picker { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    button, .button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 38px;
      border: 1px solid #115dc7;
      border-radius: 6px;
      padding: 8px 13px;
      background: var(--accent);
      color: #fff;
      font: inherit;
      font-weight: 800;
      text-decoration: none;
      cursor: pointer;
      white-space: nowrap;
    }
    button.secondary, .button.secondary { border-color: var(--line); background: #fff; color: var(--text); }
    button.ghost { border-color: transparent; background: transparent; color: var(--accent); padding-inline: 8px; }
    button.danger { border-color: #ad2927; background: var(--red); }
    button.panel-toggle {
      width: 34px;
      min-width: 34px;
      min-height: 34px;
      padding: 0;
      border-color: var(--line);
      border-radius: 8px;
      background: var(--accent-soft);
      color: #124f9f;
      font-size: 18px;
      line-height: 1;
    }
    .muted { color: var(--muted); font-size: 13px; }
    .error {
      padding: 10px 12px;
      border: 1px solid #f0b5b3;
      border-radius: 8px;
      background: var(--red-soft);
      color: var(--red);
      font-weight: 700;
    }
    .cards { display: grid; gap: 12px; }
    .fold {
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fff;
    }
    .fold + .fold { margin-top: 12px; }
    .fold > summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 54px;
      padding: 13px 14px;
      cursor: pointer;
      font-weight: 850;
      list-style: none;
      background: #fff;
      transition: background-color 0.15s ease, box-shadow 0.15s ease;
    }
    .fold > summary:hover { background: #f7faff; }
    .fold > summary:focus-visible {
      outline: 3px solid rgba(23, 105, 224, 0.22);
      outline-offset: -3px;
    }
    .fold > summary::-webkit-details-marker { display: none; }
    .fold-title {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1;
      flex-wrap: wrap;
    }
    .fold > summary::after {
      content: "+";
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      flex: 0 0 32px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--accent-soft);
      color: #124f9f;
      font-weight: 900;
    }
    .fold[open] > summary {
      border-bottom: 1px solid var(--line);
      background: #fbfcfe;
    }
    .fold[open] > summary::after { content: "-"; }
    .fold-body { display: grid; gap: 12px; padding: 12px; }
    .links {
      display: grid;
      gap: 8px;
      padding: 10px;
      border: 1px dashed #c7d2e2;
      border-radius: 8px;
      background: #fff;
    }
    .link-line { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 8px; align-items: start; }
    code {
      padding: 2px 5px;
      border-radius: 4px;
      background: #edf1f6;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      overflow-wrap: anywhere;
    }
    .login-screen {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #eef2f6;
    }
    .login-panel {
      width: min(100%, 430px);
      display: grid;
      gap: 18px;
      padding: 24px;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      box-shadow: var(--shadow);
    }
    .login-brand { display: flex; align-items: center; gap: 12px; }
    @media (max-width: 860px) {
      .app-header { align-items: flex-start; padding: 14px 16px; }
      .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .two, .three { grid-template-columns: 1fr; }
      .layout { width: min(100% - 24px, 1240px); margin-top: 16px; }
      .link-line { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>${body}</body>
</html>`;
}

export function renderLogin(error?: string): string {
  return page(
    T.loginTitle,
    `<main class="login-screen">
      <form class="login-panel" method="post" action="/login">
        <div class="login-brand">
          <div class="brand-mark">ST</div>
          <div class="brand-copy">
            <h1>SubTools</h1>
            <span>${T.security}</span>
          </div>
        </div>
        <p>${T.loginHint}</p>
        ${error ? `<div class="error">${escapeHtml(error)}</div>` : ""}
        <label>${T.password}
          <input name="password" type="password" autocomplete="current-password" required autofocus>
        </label>
        <button type="submit">${T.login}</button>
      </form>
    </main>`
  );
}

function panelToggle(): string {
  return `<button class="panel-toggle" type="button" data-panel-toggle aria-expanded="true" aria-label="${T.collapse}" title="${T.collapse}">-</button>`;
}

function templateForm(template: NodeTemplate | undefined): string {
  const isNew = !template;
  const value = template ?? {
    id: "",
    remark: "",
    protocol: "vless" as Protocol,
    host: "",
    sni: "",
    port: 443,
    uuid: "",
    password: "",
    path: "/",
    tls: true,
    network: "ws",
    ech: ""
  };

  return `<form class="panel ${isNew ? "create" : "collapsible"}" method="post" action="/admin/templates/save">
    <input type="hidden" name="id" value="${escapeHtml(value.id)}">
    <div class="panel-head">
      <div class="stack">
        <h3>${isNew ? T.newTemplate : escapeHtml(value.remark)}</h3>
        ${isNew ? "" : `<span class="muted">${escapeHtml(value.id)}</span>`}
      </div>
      <div class="panel-actions">
        <span class="pill">${isNew ? T.newTemplate : escapeHtml(protocolLabel(value))}</span>
        ${isNew ? "" : panelToggle()}
      </div>
    </div>
    <div class="grid three">
      <label>${T.remark}
        <input name="remark" value="${escapeHtml(value.remark)}" required>
      </label>
      <label>${T.protocol}
        <select name="protocol">
          <option value="vless"${selected(value.protocol, "vless")}>VLESS</option>
          <option value="vmess"${selected(value.protocol, "vmess")}>VMess</option>
          <option value="trojan"${selected(value.protocol, "trojan")}>Trojan</option>
        </select>
      </label>
      <label>${T.port}
        <input name="port" type="number" min="1" max="65535" value="${value.port}" required>
      </label>
    </div>
    <div class="grid two">
      <label>Host
        <input name="host" value="${escapeHtml(value.host)}" autocomplete="off">
      </label>
      <label>SNI
        <input name="sni" value="${escapeHtml(value.sni)}" autocomplete="off">
      </label>
    </div>
    <div class="grid two">
      <label>UUID
        <input name="uuid" value="${escapeHtml(value.uuid)}" placeholder="VLESS / VMess" autocomplete="off">
      </label>
      <label>Trojan Password
        <input name="password" value="${escapeHtml(value.password)}" placeholder="Trojan" autocomplete="off">
      </label>
    </div>
    <div class="grid three">
      <label>Path
        <input name="path" value="${escapeHtml(value.path)}" autocomplete="off">
      </label>
      <label>Network
        <select name="network">
          <option value="ws"${selected(value.network, "ws")}>WS</option>
          <option value="tcp"${selected(value.network, "tcp")}>TCP</option>
        </select>
      </label>
      <label>${T.echConfig}
        <input name="ech" value="${escapeHtml(value.ech)}" placeholder="cloudflare-ech.com 或 ECHConfigList Base64" autocomplete="off">
      </label>
    </div>
    <div class="row">
      <label class="check"><input type="checkbox" name="tls"${checked(value.tls)}> TLS</label>
    </div>
    <div class="row">
      <button type="submit">${isNew ? T.createTemplate : T.saveTemplate}</button>
      ${isNew ? "" : `<button class="danger" type="submit" formaction="/admin/templates/delete">${T.delete}</button>`}
    </div>
  </form>`;
}

function groupForm(group: IpGroup | undefined, templates: NodeTemplate[], origin: string): string {
  const isNew = !group;
  const value = group ?? {
    id: "",
    name: "",
    ipText: "",
    ips: [],
    templateIds: templates.map((template) => template.id),
    subscriptionToken: "",
    updatedAt: ""
  };
  const clashUrl = group ? `${origin}/sub/${encodeURIComponent(group.id)}/${encodeURIComponent(group.subscriptionToken)}?format=clash` : "";
  const v2rayUrl = group ? `${origin}/sub/${encodeURIComponent(group.id)}/${encodeURIComponent(group.subscriptionToken)}?format=v2rayn` : "";

  return `<form class="panel ${isNew ? "create" : "collapsible"}" method="post" action="/admin/groups/save">
    <input type="hidden" name="id" value="${escapeHtml(value.id)}">
    <div class="panel-head">
      <div class="stack">
        <h3>${isNew ? T.newGroup : escapeHtml(value.name)}</h3>
        ${isNew ? "" : `<span class="muted">${value.ips.length} ${T.endpointCount} · ${T.updatedAt} ${escapeHtml(value.updatedAt)}</span>`}
      </div>
      <div class="panel-actions">
        <span class="pill green">${value.templateIds.length} ${T.templates}</span>
        ${isNew ? "" : panelToggle()}
      </div>
    </div>
    <label>${T.groupName}
      <input name="name" value="${escapeHtml(value.name)}" required>
    </label>
    <label>${T.ipText}
      <textarea name="ipText" spellcheck="false" placeholder="1.1.1.1&#10;1.0.0.1:8443&#10;2606:4700:4700::1111&#10;[2606:4700:4700::1001]:2053">${escapeHtml(value.ipText)}</textarea>
    </label>
    <div class="stack">
      <div class="section-head">
        <strong>${T.selectTemplates}</strong>
        <div class="row">
          <button class="ghost" type="button" data-template-action="all">${T.selectAll}</button>
          <button class="ghost" type="button" data-template-action="none">${T.clear}</button>
        </div>
      </div>
      <div class="template-picker" data-template-picker>
        ${templates.length === 0 ? `<span class="muted">${T.noTemplates}</span>` : templates.map((template) => `<label class="check"><input type="checkbox" name="templateIds" value="${escapeHtml(template.id)}"${checked(value.templateIds.includes(template.id))}> ${escapeHtml(template.remark)} (${escapeHtml(template.protocol)})</label>`).join("")}
      </div>
    </div>
    ${isNew ? "" : `<div class="links">
      <strong>${T.links}</strong>
      <div class="link-line"><span class="muted">Clash Verge</span><code>${escapeHtml(clashUrl)}</code></div>
      <div class="link-line"><span class="muted">v2rayN</span><code>${escapeHtml(v2rayUrl)}</code></div>
    </div>`}
    <div class="row">
      <button type="submit">${isNew ? T.createGroup : T.saveGroup}</button>
      ${isNew ? "" : `<button class="secondary" type="submit" formaction="/admin/groups/refresh-token">${T.refreshToken}</button><button class="danger" type="submit" formaction="/admin/groups/delete">${T.delete}</button>`}
    </div>
  </form>`;
}

function adminScript(): string {
  return `<script>
document.addEventListener("click", function (event) {
  var panelButton = event.target.closest("[data-panel-toggle]");
  if (panelButton) {
    var panel = panelButton.closest(".panel");
    if (!panel) return;
    var collapsed = panel.classList.toggle("collapsed");
    var label = collapsed ? "${T.expand}" : "${T.collapse}";
    panelButton.textContent = collapsed ? "+" : "-";
    panelButton.setAttribute("aria-expanded", String(!collapsed));
    panelButton.setAttribute("aria-label", label);
    panelButton.setAttribute("title", label);
    return;
  }

  var button = event.target.closest("[data-template-action]");
  if (!button) return;
  var form = button.closest("form");
  if (!form) return;
  var checked = button.getAttribute("data-template-action") === "all";
  form.querySelectorAll('[name="templateIds"]').forEach(function (input) {
    input.checked = checked;
  });
});
</script>`;
}

function fold(title: string, count: number | undefined, body: string, open = false): string {
  const countBadge = count === undefined ? "" : `<span class="pill">${count} ${T.itemUnit}</span>`;
  return `<details class="fold"${open ? " open" : ""}>
    <summary><span class="fold-title"><span>${title}</span>${countBadge}</span></summary>
    <div class="fold-body">${body}</div>
  </details>`;
}

export function renderAdmin(config: AppConfig, requestUrl: string, error?: string): string {
  const origin = new URL(requestUrl).origin;
  const latestGroup = config.groups.reduce<string | undefined>((latest, group) => {
    if (!latest || group.updatedAt > latest) {
      return group.updatedAt;
    }
    return latest;
  }, undefined);

  const body = `<header class="app-header">
    <div class="brand">
      <div class="brand-mark">ST</div>
      <div class="brand-copy">
        <h1>${T.adminTitle}</h1>
        <span>${escapeHtml(origin)}</span>
      </div>
    </div>
    <form method="post" action="/logout"><button class="secondary" type="submit">${T.logout}</button></form>
  </header>
  <main class="layout">
    ${error ? `<div class="error">${escapeHtml(error)}</div>` : ""}
    <div class="metrics">
      <div class="metric"><span>${T.templateCount}</span><strong>${config.templates.length}</strong></div>
      <div class="metric"><span>${T.groupCount}</span><strong>${config.groups.length}</strong></div>
      <div class="metric"><span>${T.endpointCount}</span><strong>${countEndpoints(config)}</strong></div>
      <div class="metric"><span>${T.lastUpdated}</span><strong class="meta">${escapeHtml(latestGroup ?? T.emptyTime)}</strong></div>
    </div>
    <div class="workspace">
      <section class="section">
        <div class="section-head">
          <div class="section-title">
            <h2>${T.templates}</h2>
            <span>VLESS / VMess / Trojan</span>
          </div>
          <span class="pill green">${T.active}</span>
        </div>
        <div class="cards">
          ${fold(T.newTemplate, undefined, templateForm(undefined), true)}
          ${fold(T.savedTemplates, config.templates.length, config.templates.length === 0 ? `<span class="muted">${T.noTemplates}</span>` : config.templates.map((template) => templateForm(template)).join(""), true)}
        </div>
      </section>
      <section class="section">
        <div class="section-head">
          <div class="section-title">
            <h2>${T.groups}</h2>
            <span>Clash Verge / v2rayN</span>
          </div>
        </div>
        <div class="cards">
          ${fold(T.newGroup, undefined, groupForm(undefined, config.templates, origin), true)}
          ${fold(T.savedGroups, config.groups.length, config.groups.length === 0 ? `<span class="muted">${T.noGroups}</span>` : config.groups.map((group) => groupForm(group, config.templates, origin)).join(""), true)}
        </div>
      </section>
      <section class="section">
        <div class="section-head">
          <div class="section-title">
            <h2>${T.apiUpdate}</h2>
            <span>PUT /api/groups/{groupId}/ips</span>
          </div>
        </div>
        <div class="links">
          <div class="link-line"><span class="muted">Endpoint</span><code>PUT ${escapeHtml(origin)}/api/groups/{groupId}/ips</code></div>
          <div class="link-line"><span class="muted">Auth</span><code>Authorization: Bearer &lt;API_TOKEN&gt;</code></div>
        </div>
      </section>
    </div>
  </main>
  ${adminScript()}`;
  return page(T.adminTitle, body);
}
