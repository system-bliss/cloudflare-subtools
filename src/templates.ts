import type { Network, NodeTemplate, Protocol, ValidationResult } from "./types";

const PROTOCOLS = new Set<Protocol>(["vless", "vmess", "trojan"]);
const NETWORKS = new Set<Network>(["tcp", "ws"]);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateTemplate(template: NodeTemplate): ValidationResult {
  const errors: string[] = [];

  if (!template.remark.trim()) {
    errors.push("Remark is required");
  }
  if (!PROTOCOLS.has(template.protocol)) {
    errors.push("Protocol must be vless, vmess, or trojan");
  }
  if (!NETWORKS.has(template.network)) {
    errors.push("Network must be tcp or ws");
  }
  if (!Number.isInteger(template.port) || template.port < 1 || template.port > 65535) {
    errors.push("Port must be between 1 and 65535");
  }
  if ((template.protocol === "vless" || template.protocol === "vmess") && !UUID_PATTERN.test(template.uuid)) {
    errors.push("UUID is required for VLESS and VMess templates");
  }
  if (template.protocol === "trojan" && !template.password.trim()) {
    errors.push("Password is required for Trojan templates");
  }
  if (template.network === "ws" && template.path && !template.path.startsWith("/")) {
    errors.push("WebSocket path must start with /");
  }

  return { ok: errors.length === 0, errors };
}

export function normalizeTemplate(template: NodeTemplate): NodeTemplate {
  return {
    ...template,
    remark: template.remark.trim(),
    host: template.host.trim(),
    sni: template.sni.trim(),
    uuid: template.uuid.trim(),
    password: template.password.trim(),
    path: template.path.trim(),
    ech: template.ech.trim()
  };
}
