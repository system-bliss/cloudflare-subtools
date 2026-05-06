const SESSION_COOKIE = "subtools_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function textBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

async function hmac(secret: string, value: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    textBytes(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, textBytes(value)));
}

async function digest(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", textBytes(value)));
}

function timingSafeBytesEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }

  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left[index] ^ right[index];
  }
  return diff === 0;
}

export async function timingSafeStringEqual(left: string, right: string): Promise<boolean> {
  return timingSafeBytesEqual(await digest(left), await digest(right));
}

function getCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) {
    return undefined;
  }

  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) {
      return value.join("=");
    }
  }

  return undefined;
}

export async function createSessionCookie(env: Env, request: Request): Promise<string> {
  const random = new Uint8Array(18);
  crypto.getRandomValues(random);
  const payload = `${Date.now()}.${base64UrlEncode(random)}`;
  const signature = base64UrlEncode(await hmac(env.SESSION_SECRET, payload));
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";

  return `${SESSION_COOKIE}=${payload}.${signature}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

export async function verifySession(request: Request, env: Env): Promise<boolean> {
  const cookie = getCookie(request, SESSION_COOKIE);
  if (!cookie) {
    return false;
  }

  const parts = cookie.split(".");
  if (parts.length !== 3) {
    return false;
  }

  const [createdAtValue, nonce, signature] = parts;
  const createdAt = Number(createdAtValue);
  if (!Number.isFinite(createdAt) || Date.now() - createdAt > SESSION_MAX_AGE_SECONDS * 1000) {
    return false;
  }

  const expected = await hmac(env.SESSION_SECRET, `${createdAtValue}.${nonce}`);
  try {
    return timingSafeBytesEqual(base64UrlToBytes(signature), expected);
  } catch {
    return false;
  }
}

export async function verifyBearerToken(request: Request, env: Env): Promise<boolean> {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return false;
  }

  return timingSafeStringEqual(match[1], env.API_TOKEN);
}
