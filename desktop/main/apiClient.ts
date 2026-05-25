import type { AppConfig, UploadResponse } from "../shared/types.js";

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: string
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

function normalizeBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) {
    throw new Error("Base URL is required");
  }

  const url = new URL(trimmed);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Base URL must start with http:// or https://");
  }
  return url.origin;
}

function authHeaders(apiToken: string): Record<string, string> {
  const token = apiToken.trim();
  if (!token) {
    throw new Error("API token is required");
  }
  return { authorization: `Bearer ${token}` };
}

async function readJson<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T;
  }

  const body = await response.text();
  throw new ApiRequestError(`API request failed with status ${response.status}`, response.status, body);
}

export async function fetchRemoteConfig(
  baseUrl: string,
  apiToken: string,
  fetcher: FetchLike = fetch
): Promise<AppConfig> {
  const response = await fetcher(`${normalizeBaseUrl(baseUrl)}/api/config`, {
    headers: authHeaders(apiToken)
  });
  return readJson<AppConfig>(response);
}

export async function uploadGroupIps(
  baseUrl: string,
  apiToken: string,
  groupId: string,
  ipText: string,
  fetcher: FetchLike = fetch
): Promise<UploadResponse> {
  const encodedGroupId = encodeURIComponent(groupId);
  const response = await fetcher(`${normalizeBaseUrl(baseUrl)}/api/groups/${encodedGroupId}/ips`, {
    method: "PUT",
    headers: {
      ...authHeaders(apiToken),
      "content-type": "text/plain; charset=utf-8"
    },
    body: ipText
  });
  return readJson<UploadResponse>(response);
}
