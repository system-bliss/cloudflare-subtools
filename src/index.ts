import {
  clearSessionCookie,
  createSessionCookie,
  timingSafeStringEqual,
  verifyBearerToken,
  verifySession
} from "./auth";
import { renderAdmin, renderLogin } from "./html";
import { parseIpList } from "./ip";
import { loadConfig, saveConfig } from "./storage";
import { renderClashSubscription, renderV2rayNSubscription } from "./subscriptions";
import { normalizeTemplate, validateTemplate } from "./templates";
import type { AppConfig, IpGroup, Network, NodeTemplate, Protocol } from "./types";

const MAX_API_BODY_BYTES = 128 * 1024;

function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");

  return new Response(JSON.stringify(data), {
    ...init,
    headers
  });
}

function html(body: string, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "text/html; charset=utf-8");

  return new Response(body, {
    ...init,
    headers
  });
}

function text(body: string, contentType: string, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", contentType);

  return new Response(body, {
    ...init,
    headers
  });
}

function redirect(location: string, status = 302, headers?: HeadersInit): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("location", location);
  return new Response(null, { status, headers: responseHeaders });
}

function notFound(): Response {
  return json({ error: "Not found" }, { status: 404 });
}

function formValue(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function formValues(form: FormData, key: string): string[] {
  return form.getAll(key).filter((value): value is string => typeof value === "string");
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function parseTemplateForm(form: FormData): NodeTemplate {
  return normalizeTemplate({
    id: formValue(form, "id") || crypto.randomUUID(),
    remark: formValue(form, "remark"),
    protocol: formValue(form, "protocol") as Protocol,
    host: formValue(form, "host"),
    sni: formValue(form, "sni"),
    port: Number(formValue(form, "port")),
    uuid: formValue(form, "uuid"),
    password: formValue(form, "password"),
    path: formValue(form, "path"),
    tls: form.get("tls") === "on",
    network: formValue(form, "network") as Network,
    ech: formValue(form, "ech")
  });
}

function updateTemplate(config: AppConfig, template: NodeTemplate, now: string): AppConfig {
  const templates = config.templates.some((existing) => existing.id === template.id)
    ? config.templates.map((existing) => (existing.id === template.id ? template : existing))
    : [...config.templates, template];

  return { ...config, templates, updatedAt: now };
}

function deleteTemplate(config: AppConfig, templateId: string, now: string): AppConfig {
  return {
    ...config,
    templates: config.templates.filter((template) => template.id !== templateId),
    groups: config.groups.map((group) => ({
      ...group,
      templateIds: group.templateIds.filter((id) => id !== templateId)
    })),
    updatedAt: now
  };
}

function parseGroupForm(form: FormData, existing: IpGroup | undefined, templateIds: string[], now: string): IpGroup {
  const ipText = formValue(form, "ipText");
  const selectedTemplates = formValues(form, "templateIds").filter((id) => templateIds.includes(id));

  return {
    id: existing?.id ?? (formValue(form, "id") || crypto.randomUUID()),
    name: formValue(form, "name").trim(),
    ipText,
    ips: parseIpList(ipText),
    templateIds: selectedTemplates,
    subscriptionToken: existing?.subscriptionToken ?? randomToken(),
    updatedAt: now
  };
}

function updateGroup(config: AppConfig, group: IpGroup, now: string): AppConfig {
  const groups = config.groups.some((existing) => existing.id === group.id)
    ? config.groups.map((existing) => (existing.id === group.id ? group : existing))
    : [...config.groups, group];

  return { ...config, groups, updatedAt: now };
}

function deleteGroup(config: AppConfig, groupId: string, now: string): AppConfig {
  return {
    ...config,
    groups: config.groups.filter((group) => group.id !== groupId),
    updatedAt: now
  };
}

async function requireAdmin(request: Request, env: Env): Promise<Response | undefined> {
  if (await verifySession(request, env)) {
    return undefined;
  }
  return redirect("/login");
}

async function handleLoginGet(request: Request, env: Env): Promise<Response> {
  if (await verifySession(request, env)) {
    return redirect("/admin");
  }
  return html(renderLogin());
}

async function handleLoginPost(request: Request, env: Env): Promise<Response> {
  const form = await request.formData();
  const password = formValue(form, "password");

  if (!(await timingSafeStringEqual(password, env.ADMIN_PASSWORD))) {
    return html(renderLogin("密码错误"), { status: 401 });
  }

  return redirect("/admin", 303, {
    "set-cookie": await createSessionCookie(env, request)
  });
}

async function handleAdminGet(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) {
    return denied;
  }

  const config = await loadConfig(env.SUBTOOLS_KV);
  return html(renderAdmin(config, request.url));
}

async function handleTemplateSave(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) {
    return denied;
  }

  const form = await request.formData();
  const template = parseTemplateForm(form);
  const result = validateTemplate(template);
  const config = await loadConfig(env.SUBTOOLS_KV);
  if (!result.ok) {
    return html(renderAdmin(config, request.url, result.errors.join("; ")), { status: 400 });
  }

  await saveConfig(env.SUBTOOLS_KV, updateTemplate(config, template, new Date().toISOString()));
  return redirect("/admin", 303);
}

async function handleTemplateDelete(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) {
    return denied;
  }

  const form = await request.formData();
  const config = await loadConfig(env.SUBTOOLS_KV);
  await saveConfig(env.SUBTOOLS_KV, deleteTemplate(config, formValue(form, "id"), new Date().toISOString()));
  return redirect("/admin", 303);
}

async function handleGroupSave(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) {
    return denied;
  }

  const form = await request.formData();
  const config = await loadConfig(env.SUBTOOLS_KV);
  const existing = config.groups.find((group) => group.id === formValue(form, "id"));
  const now = new Date().toISOString();

  try {
    const group = parseGroupForm(
      form,
      existing,
      config.templates.map((template) => template.id),
      now
    );
    if (!group.name) {
      return html(renderAdmin(config, request.url, "Group name is required"), { status: 400 });
    }
    await saveConfig(env.SUBTOOLS_KV, updateGroup(config, group, now));
    return redirect("/admin", 303);
  } catch (error) {
    return html(renderAdmin(config, request.url, error instanceof Error ? error.message : "Invalid IP content"), {
      status: 400
    });
  }
}

async function handleGroupDelete(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) {
    return denied;
  }

  const form = await request.formData();
  const config = await loadConfig(env.SUBTOOLS_KV);
  await saveConfig(env.SUBTOOLS_KV, deleteGroup(config, formValue(form, "id"), new Date().toISOString()));
  return redirect("/admin", 303);
}

async function handleGroupRefreshToken(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) {
    return denied;
  }

  const form = await request.formData();
  const groupId = formValue(form, "id");
  const now = new Date().toISOString();
  const config = await loadConfig(env.SUBTOOLS_KV);
  const groups = config.groups.map((group) =>
    group.id === groupId ? { ...group, subscriptionToken: randomToken(), updatedAt: now } : group
  );

  await saveConfig(env.SUBTOOLS_KV, { ...config, groups, updatedAt: now });
  return redirect("/admin", 303);
}

async function handleLogout(): Promise<Response> {
  return redirect("/login", 303, {
    "set-cookie": clearSessionCookie()
  });
}

async function findSubscriptionGroup(config: AppConfig, groupId: string, token: string): Promise<IpGroup | undefined> {
  const group = config.groups.find((candidate) => candidate.id === groupId);
  if (!group || !(await timingSafeStringEqual(group.subscriptionToken, token))) {
    return undefined;
  }
  return group;
}

async function handleSubscription(url: URL, env: Env): Promise<Response> {
  const [, , encodedGroupId, encodedToken] = url.pathname.split("/");
  if (!encodedGroupId || !encodedToken) {
    return notFound();
  }

  const config = await loadConfig(env.SUBTOOLS_KV);
  const group = await findSubscriptionGroup(config, decodeURIComponent(encodedGroupId), decodeURIComponent(encodedToken));
  if (!group) {
    return notFound();
  }

  const format = url.searchParams.get("format") ?? "clash";
  if (format === "v2rayn") {
    return text(renderV2rayNSubscription(group, config.templates), "text/plain; charset=utf-8");
  }
  if (format === "clash") {
    return text(renderClashSubscription(group, config.templates), "text/yaml; charset=utf-8");
  }

  return json({ error: "Unsupported subscription format" }, { status: 400 });
}

async function readBodyTextWithLimit(request: Request): Promise<string> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_API_BODY_BYTES) {
    throw new Error("Request body is too large");
  }

  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    total += value.byteLength;
    if (total > MAX_API_BODY_BYTES) {
      throw new Error("Request body is too large");
    }
    chunks.push(value);
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder().decode(body);
}

async function readIpUpdateBody(request: Request): Promise<string> {
  const body = await readBodyTextWithLimit(request);
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return body;
  }

  const parsed = JSON.parse(body) as { ips?: unknown };
  if (typeof parsed.ips === "string") {
    return parsed.ips;
  }
  if (Array.isArray(parsed.ips) && parsed.ips.every((item) => typeof item === "string")) {
    return parsed.ips.join("\n");
  }
  throw new Error("JSON body must contain ips as a string or string array");
}

async function handleApiUpdateIps(request: Request, url: URL, env: Env): Promise<Response> {
  if (!(await verifyBearerToken(request, env))) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  const [, , , encodedGroupId] = url.pathname.split("/");
  const groupId = decodeURIComponent(encodedGroupId ?? "");
  const config = await loadConfig(env.SUBTOOLS_KV);
  const group = config.groups.find((candidate) => candidate.id === groupId);
  if (!group) {
    return notFound();
  }

  try {
    const ipText = await readIpUpdateBody(request);
    const ips = parseIpList(ipText);
    const now = new Date().toISOString();
    const groups = config.groups.map((candidate) =>
      candidate.id === groupId ? { ...candidate, ipText, ips, updatedAt: now } : candidate
    );
    await saveConfig(env.SUBTOOLS_KV, { ...config, groups, updatedAt: now });

    return json({ ok: true, groupId, count: ips.length, updatedAt: now });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Invalid request body" }, { status: 400 });
  }
}

async function handleApiConfig(request: Request, env: Env): Promise<Response> {
  if (!(await verifyBearerToken(request, env))) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  return json(await loadConfig(env.SUBTOOLS_KV));
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "cloudflare-subtools" });
    }

    if (request.method === "GET" && url.pathname === "/") {
      return json({
        name: "cloudflare-subtools",
        status: "ready",
        admin: "/admin"
      });
    }

    if (request.method === "GET" && url.pathname === "/login") {
      return handleLoginGet(request, env);
    }

    if (request.method === "POST" && url.pathname === "/login") {
      return handleLoginPost(request, env);
    }

    if (request.method === "POST" && url.pathname === "/logout") {
      return handleLogout();
    }

    if (request.method === "GET" && url.pathname === "/admin") {
      return handleAdminGet(request, env);
    }

    if (request.method === "POST" && url.pathname === "/admin/templates/save") {
      return handleTemplateSave(request, env);
    }

    if (request.method === "POST" && url.pathname === "/admin/templates/delete") {
      return handleTemplateDelete(request, env);
    }

    if (request.method === "POST" && url.pathname === "/admin/groups/save") {
      return handleGroupSave(request, env);
    }

    if (request.method === "POST" && url.pathname === "/admin/groups/delete") {
      return handleGroupDelete(request, env);
    }

    if (request.method === "POST" && url.pathname === "/admin/groups/refresh-token") {
      return handleGroupRefreshToken(request, env);
    }

    if (request.method === "GET" && url.pathname.startsWith("/sub/")) {
      return handleSubscription(url, env);
    }

    if (request.method === "GET" && url.pathname === "/api/config") {
      return handleApiConfig(request, env);
    }

    if (request.method === "PUT" && url.pathname.startsWith("/api/groups/") && url.pathname.endsWith("/ips")) {
      return handleApiUpdateIps(request, url, env);
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    return notFound();
  }
} satisfies ExportedHandler<Env>;
