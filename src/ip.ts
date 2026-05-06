import type { ParsedEndpoint } from "./types";

function parsePort(value: string | undefined, lineNumber: number): number | undefined {
  if (!value) {
    return undefined;
  }

  if (!/^\d+$/.test(value)) {
    throw new Error(`Line ${lineNumber}: port must be numeric`);
  }

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Line ${lineNumber}: port must be between 1 and 65535`);
  }

  return port;
}

function isIPv4(host: string): boolean {
  const parts = host.split(".");
  return (
    parts.length === 4 &&
    parts.every((part) => {
      if (!/^\d+$/.test(part)) {
        return false;
      }
      const value = Number(part);
      return value >= 0 && value <= 255 && String(value) === String(Number(part));
    })
  );
}

function isIPv6(host: string): boolean {
  if (!host.includes(":") || !/^[0-9a-fA-F:.]+$/.test(host)) {
    return false;
  }

  try {
    new URL(`https://[${host}]/`);
    return true;
  } catch {
    return false;
  }
}

export function parseEndpoint(line: string, lineNumber = 1): ParsedEndpoint {
  const raw = line.trim();
  if (!raw) {
    throw new Error(`Line ${lineNumber}: address cannot be empty`);
  }

  const bracketedIPv6 = raw.match(/^\[([0-9a-fA-F:.]+)\](?::(\d+))?$/);
  if (bracketedIPv6) {
    const host = bracketedIPv6[1];
    if (!isIPv6(host)) {
      throw new Error(`Line ${lineNumber}: invalid IPv6 address`);
    }
    return { host, port: parsePort(bracketedIPv6[2], lineNumber), raw };
  }

  const ipv4 = raw.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::([^:]+))?$/);
  if (ipv4) {
    const host = ipv4[1];
    if (!isIPv4(host)) {
      throw new Error(`Line ${lineNumber}: invalid IPv4 address`);
    }
    return { host, port: parsePort(ipv4[2], lineNumber), raw };
  }

  if (raw.includes(":")) {
    if (!isIPv6(raw)) {
      throw new Error(`Line ${lineNumber}: invalid IPv6 address`);
    }
    return { host: raw, port: undefined, raw };
  }

  throw new Error(`Line ${lineNumber}: invalid IP address`);
}

export function parseIpList(input: string): ParsedEndpoint[] {
  const endpoints: ParsedEndpoint[] = [];
  const lines = input.replace(/\r/g, "").split("\n");

  for (const [index, line] of lines.entries()) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    endpoints.push(parseEndpoint(trimmed, index + 1));
  }

  return endpoints;
}
